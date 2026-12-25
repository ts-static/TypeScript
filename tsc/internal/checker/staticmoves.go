package checker

import (
	"math"
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// An element after the spread of a tuple with optional elements moves to the front if one of these is missing. In ts-static, its
// type is added to all places that it can move to, so `[...a, ...b]` has type `[(string | bigint)?, bigint?]` for `a: [string?]`
// and `b: [bigint?]`. TypeScript gives it the type `[string?, bigint?]`.
//
// Only spreads move elements. In a type such as `[string?, ...bigint[]]`, each element has its written place.

// movedGroup is a part of a tuple type in which no element moves relative to another one. It is the spread of a tuple or array, or
// consecutive elements that aren't spread.
type movedGroup struct {
	types    []*Type
	infos    []TupleElementInfo
	isSpread bool
}

// hasSlack reports whether the elements after the spread can move.
func (g *movedGroup) hasSlack() bool {
	return g.isSpread && core.Some(g.infos, func(info TupleElementInfo) bool { return info.flags&ElementFlagsOptional != 0 })
}

func (g *movedGroup) mentionsTypeParameter() bool {
	return core.Some(g.infos, func(info TupleElementInfo) bool { return info.flags&ElementFlagsVariadic != 0 })
}

// newMovedGroup returns the elements that a part of a tuple type stands for.
func (c *Checker) newMovedGroup(t *Type, info TupleElementInfo) *movedGroup {
	group := &movedGroup{types: []*Type{t}, infos: []TupleElementInfo{info}, isSpread: info.flags&ElementFlagsVariadic != 0}
	if !group.isSpread {
		return group
	}
	if isTupleType(t) {
		group.types, group.infos = c.getElementTypes(t), t.TargetTupleType().elementInfos
	} else if !c.isGenericSpread(t) && c.isArrayLikeType(t) {
		group.types, group.infos = []*Type{c.getIndexTypeOfType(t, c.numberType)}, []TupleElementInfo{{flags: ElementFlagsRest, labeledDeclaration: info.labeledDeclaration}}
	}
	return group
}

// isGenericSpread reports whether a spread depends on a type parameter, so that it can't be replaced by its elements.
func (c *Checker) isGenericSpread(t *Type) bool {
	return someContainedType(t, func(t *Type) bool {
		return t.flags&TypeFlagsInstantiableNonPrimitive != 0 || c.isGenericMappedType(t)
	})
}

// isMovingSpread reports whether elements after the spread of a type can move.
func isMovingSpread(t *Type, info TupleElementInfo) bool {
	return info.flags&ElementFlagsVariadic != 0 && isTupleType(t) && t.TargetTupleType().combinedFlags&ElementFlagsOptional != 0
}

// moveTupleElements returns the elements of a tuple type after adding the types of those that can move. The spread of a tuple with
// optional elements stays as it is if a type parameter decides where the later elements are, as in `[...[string?], ...T]`. Filling
// in `T` creates the type again.
func (c *Checker) moveTupleElements(elementTypes []*Type, elementInfos []TupleElementInfo) ([]*Type, []TupleElementInfo) {
	moves := false
	for i, t := range elementTypes {
		moves = moves || isMovingSpread(t, elementInfos[i])
	}
	if !moves {
		return elementTypes, elementInfos
	}
	var groups []*movedGroup
	for i := 0; i < len(elementTypes); {
		if elementInfos[i].flags&ElementFlagsVariadic != 0 {
			groups = append(groups, c.newMovedGroup(elementTypes[i], elementInfos[i]))
			i++
			continue
		}
		start := i
		for i < len(elementTypes) && elementInfos[i].flags&ElementFlagsVariadic == 0 {
			i++
		}
		group := &movedGroup{types: elementTypes[start:i], infos: elementInfos[start:i]}
		if t := c.createTupleTypeEx(group.types, group.infos, false /*readonly*/); isTupleType(t) {
			group.types, group.infos = c.getElementTypes(t), t.TargetTupleType().elementInfos
		}
		groups = append(groups, group)
	}
	var types []*Type
	var infos []TupleElementInfo
	add := func(group *movedGroup) {
		types, infos = append(types, group.types...), append(infos, group.infos...)
	}
	lastGeneric := core.FindLastIndex(groups, (*movedGroup).mentionsTypeParameter)
	for i, group := range groups[:lastGeneric+1] {
		if !group.hasSlack() || i == len(groups)-1 {
			add(group)
			continue
		}
		// The required elements before the optional ones have a fixed place in the spread.
		required := slices.IndexFunc(group.infos, func(info TupleElementInfo) bool { return info.flags&ElementFlagsRequired == 0 })
		add(&movedGroup{types: group.types[:required], infos: group.infos[:required]})
		types = append(types, c.createTupleTypeEx(group.types[required:], group.infos[required:], false /*readonly*/))
		infos = append(infos, TupleElementInfo{flags: ElementFlagsVariadic})
	}
	groups = groups[lastGeneric+1:]
	if len(groups) != 0 && core.Some(groups[:len(groups)-1], (*movedGroup).hasSlack) {
		add(c.moveElementsOfGroups(groups))
	} else {
		for _, group := range groups {
			add(group)
		}
	}
	return types, infos
}

// A placedElement is an element of a group with the places that it can have among the elements of all groups.
type placedElement struct {
	t           *Type
	info        TupleElementInfo
	first, last int // The smallest and the largest index
}

// endlessPlace is the last index of an element that can have any number of others before it.
const endlessPlace = math.MaxInt

// placedElements are the elements of each group. If there is a rest element, fixedLength is the largest index that the first one
// can start at, and otherwise it is -1.
type placedElements struct {
	groups [][]placedElement
	// The smallest and the largest index at which each group can start
	starts                            [][2]int
	minLength, maxLength, fixedLength int
}

func (c *Checker) placeElements(groups []*movedGroup) *placedElements {
	result := &placedElements{fixedLength: -1}
	for _, group := range groups {
		first, last := result.minLength, result.maxLength
		result.starts = append(result.starts, [2]int{first, last})
		var elements []placedElement
		for i, info := range group.infos {
			e := placedElement{t: c.removeMissingType(group.types[i], info.flags&ElementFlagsOptional != 0), info: info, first: first, last: last}
			if info.flags&ElementFlagsVariable != 0 {
				if result.fixedLength < 0 {
					result.fixedLength = last
				}
				last, e.last = endlessPlace, endlessPlace
			} else {
				first++
				if last != endlessPlace {
					last++
				}
			}
			if info.flags&ElementFlagsRequired != 0 {
				result.minLength++
			}
			elements = append(elements, e)
		}
		result.maxLength = last
		result.groups = append(result.groups, elements)
	}
	return result
}

// moveElementsOfGroups finds the types that can be at each place. If there is a rest element, the required elements at the end keep
// their distance from the end.
func (c *Checker) moveElementsOfGroups(groups []*movedGroup) *movedGroup {
	placed := c.placeElements(groups)
	elements, minLength, fixedLength := slices.Concat(placed.groups...), placed.minLength, placed.fixedLength
	hasRest := fixedLength >= 0
	var trailing []placedElement
	if hasRest {
		end := core.FindLastIndex(elements, func(e placedElement) bool { return e.info.flags&ElementFlagsRequired == 0 }) + 1
		elements, trailing = elements[:end], elements[end:]
		minLength -= len(trailing)
		if fixedLength = max(fixedLength, minLength); len(trailing) != 0 {
			// A tuple type has no optional elements before required ones.
			fixedLength = minLength
		}
	} else {
		fixedLength = placed.maxLength
	}
	result := &movedGroup{}
	add := func(flags ElementFlags, elements []placedElement) {
		info := TupleElementInfo{flags: flags}
		if len(elements) == 1 {
			info.labeledDeclaration = elements[0].info.labeledDeclaration
		}
		result.types = append(result.types, c.getUnionType(core.Map(elements, func(e placedElement) *Type { return e.t })))
		result.infos = append(result.infos, info)
	}
	for index := range fixedLength {
		add(core.IfElse(index < minLength, ElementFlagsRequired, ElementFlagsOptional), core.Filter(elements, func(e placedElement) bool { return e.first <= index && index <= e.last }))
	}
	if hasRest {
		add(ElementFlagsRest, core.Filter(elements, func(e placedElement) bool { return e.last >= fixedLength }))
	}
	for _, e := range trailing {
		add(ElementFlagsRequired, []placedElement{e})
	}
	return result
}
