package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
)

// Which member of a union takes a value, see ADR 0004 and docs/ts-static/member-choice.md:
//
//  1. A value whose type is a member stays as it is, see firstMatch.
//  2. Otherwise, the first member to which its type converts takes it, see firstMatch, too.
//  3. It is an error if a later member that could also take it would keep something that is lost. This file finds these losses.
//
// Data loses a property, or the entries of a dictionary. A function loses a property of its result that no longer arrives, an
// argument or a property of one that it no longer receives, or a way to call it. A number that changes loses nothing.
//
// Only the types that are known where a conversion is written decide, so the versions of a generic function don't report anything.

// A memberLoss says what a value loses in the member of a union that takes it, although a later member would keep it.
type memberLoss struct {
	message *diagnostics.Message // Has the type of the value, the two members and the name of what is lost
	name    string
	first   *Type
	later   *Type
}

// The largest number of pairs of types that are compared to find a loss
const maxLossComparisons = 1000

type lossFinder struct {
	p       *conversionPlanner
	visited map[[3]*Type]bool
	// The search was given up, because the types grow without end or depend on what a type parameter stands for.
	isUndecided bool
}

func (p *conversionPlanner) newLossFinder() *lossFinder {
	return &lossFinder{p: p, visited: make(map[[3]*Type]bool)}
}

// checkChoice looks for a loss in the conversion of a value to the member of a union that takes it, given all members.
func (p *conversionPlanner) checkChoice(plan *conversionPlan, source *Type, first *Type, members []*Type) {
	if plan.problem != nil || isPrimitiveConversionType(source) || first == source || p.c.findIdentical(source, []*Type{first}) != nil {
		return
	}
	for _, later := range members[slices.Index(members, first)+1:] {
		if p.growing != nil && p.growing.parameters[later] {
			// The value would stay as it is where the type argument is its own type.
			f := p.newLossFinder()
			if f.find(source, first, source) != nil || f.isUndecided {
				p.requireNeverTaken(source, later)
			}
			continue
		}
		if p.isGeneric(later) || !p.mayFit(source, later, false /*open*/, 0) {
			continue
		}
		f := p.newLossFinder()
		loss := f.find(source, first, later)
		switch {
		case loss == nil && !f.isUndecided:
			continue
		case !p.c.isTypeAssignableTo(source, later):
			if p.growing != nil && (p.mentionsGrowing(source) || p.mentionsGrowing(later)) {
				// It could take the value for other type arguments.
				p.growing.failed = true
				return
			}
			if !p.c.isEndlessComparison(source, later) {
				continue
			}
			plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
		case loss == nil:
			if p.growing != nil {
				p.growing.failed = true
				return
			}
			plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
		default:
			loss.first, loss.later = first, later
			plan.loss = loss
		}
		return
	}
}

// checkSplit is checkChoice for a record or tuple of which only the parts convert to a member, see selectPartTargets.
func (p *conversionPlanner) checkSplit(plan *conversionPlan, selected []*Type, members []*Type) {
	c := p.c
	source := plan.source
	if p.kindOf(source) != valueKindRecord && !isTupleType(source) || core.Some(members, p.isGeneric) {
		return
	}
	properties := p.getDataProperties(source)
	// The types that a property has in the parts that convert to a member.
	getTypes := func(prop *ast.Symbol, target *Type) []*Type {
		targetProp := c.getPropertyOfType(target, prop.Name())
		return core.Filter(p.getPartTypes(prop), func(t *Type) bool { return targetProp == nil || p.partConvertsTo(t, targetProp) })
	}
	for i, first := range selected {
		for _, later := range members[slices.Index(members, first)+1:] {
			if core.Some(c.getPropertiesOfType(later), func(prop *ast.Symbol) bool {
				return prop.Flags()&ast.SymbolFlagsOptional == 0 && c.getPropertyOfType(source, prop.Name()) == nil
			}) {
				continue
			}
			shared := make([][]*Type, len(properties))
			isPossible := true
			for j, prop := range properties {
				types := getTypes(prop, later)
				shared[j] = core.Filter(getTypes(prop, first), func(t *Type) bool { return slices.Contains(types, t) })
				isPossible = isPossible && len(shared[j]) != 0
			}
			if !isPossible || core.Some(selected[:i], func(earlier *Type) bool {
				return core.Every(properties, func(prop *ast.Symbol) bool {
					types := getTypes(prop, earlier)
					return core.Every(shared[slices.Index(properties, prop)], func(t *Type) bool { return slices.Contains(types, t) })
				})
			}) {
				// No value has both types, or an earlier member takes all that do.
				continue
			}
			f := p.newLossFinder()
			for j, prop := range properties {
				t := c.getUnionType(core.Filter(shared[j], func(t *Type) bool { return t != c.missingType }))
				if loss := f.findInProperty(prop.Name(), t, first, later); loss != nil {
					loss.first, loss.later = first, later
					plan.loss = loss
					return
				}
			}
			if f.isUndecided {
				plan.fail(diagnostics.Converting_type_0_to_type_1_needs_ever_larger_types)
				return
			}
		}
	}
}

// chooseMembers returns the members of a type to which the values of another one are converted.
func (f *lossFinder) chooseMembers(source *Type, target *Type) []*Type {
	p := f.p
	if target.flags&TypeFlagsUnion == 0 {
		return []*Type{target}
	}
	candidates := core.Filter(target.Types(), func(t *Type) bool { return p.mayFit(source, t, false /*open*/, 0) })
	match, isUndecided := p.firstMatch(source, candidates)
	if match != nil {
		return []*Type{match}
	}
	if !isUndecided {
		candidates, isUndecided = p.selectPartTargets(source, candidates)
	}
	f.isUndecided = f.isUndecided || isUndecided
	return candidates
}

// enter reports whether three types still have to be compared.
func (f *lossFinder) enter(a *Type, b *Type, c *Type) bool {
	key := [3]*Type{a, b, c}
	if f.visited[key] {
		return false
	}
	if len(f.visited) == maxLossComparisons {
		f.isUndecided = true
		return false
	}
	f.visited[key] = true
	return true
}

// skipsGeneric reports whether one of the types depends on a type parameter, so that nothing is known about it.
func (f *lossFinder) skipsGeneric(types ...*Type) bool {
	p := f.p
	if !core.Some(types, p.isGeneric) {
		return false
	}
	if p.growing != nil && core.Some(types, p.mentionsGrowing) {
		f.isUndecided = true
	}
	return true
}

// find returns something that a value loses if it is converted to one type, and keeps if it is converted to another one, or nil.
func (f *lossFinder) find(source *Type, first *Type, later *Type) *memberLoss {
	p, c := f.p, f.p.c
	source, first, later = p.normalize(source), p.normalize(first), p.normalize(later)
	if source == first || first == later || isPrimitiveConversionType(source) || !f.enter(source, first, later) {
		return nil
	}
	if source.flags&TypeFlagsUnion != 0 {
		return core.FirstNonNil(source.Types(), func(t *Type) *memberLoss { return f.find(t, first, later) })
	}
	if (first.flags|later.flags)&TypeFlagsUnion != 0 {
		for _, a := range f.chooseMembers(source, first) {
			for _, b := range f.chooseMembers(source, later) {
				if loss := f.find(source, a, b); loss != nil {
					return loss
				}
			}
		}
		return nil
	}
	if f.skipsGeneric(source, first, later) {
		return nil
	}
	kind := p.kindOf(source)
	if kind != p.kindOf(first) || kind != p.kindOf(later) {
		return nil
	}
	switch kind {
	case valueKindArray:
		for i := range p.getFixedLength(source, first, later) + 1 {
			element, a, b := p.getElementTypeAt(source, i), p.getElementTypeAt(first, i), p.getElementTypeAt(later, i)
			if element == nil || a == nil || b == nil {
				continue
			}
			if loss := f.find(element, a, b); loss != nil {
				return loss
			}
		}
	case valueKindRecord:
		for _, prop := range c.getPropertiesOfType(source) {
			if loss := f.findInProperty(prop.Name(), c.getNonMissingTypeOfSymbol(prop), first, later); loss != nil {
				return loss
			}
		}
		for _, info := range c.getIndexInfosOfType(source) {
			kept := c.getApplicableIndexInfo(later, info.keyType)
			if kept == nil {
				continue
			}
			target := c.getApplicableIndexInfo(first, info.keyType)
			if target == nil {
				return &memberLoss{message: diagnostics.A_value_of_type_0_would_become_member_1_of_this_union_and_lose_entries_that_the_later_member_2_keeps_Give_it_type_2_first_or_write_2_before_1}
			}
			if loss := f.find(info.valueType, target.valueType, kept.valueType); loss != nil {
				return loss
			}
		}
	case valueKindFunction:
		return f.findInFunction(source, first, later)
	}
	return nil
}

func newPropertyLoss(name string) *memberLoss {
	return &memberLoss{
		message: diagnostics.A_value_of_type_0_would_become_member_1_of_this_union_and_lose_3_which_the_later_member_2_keeps_Give_it_type_2_first_or_write_2_before_1,
		name:    name,
	}
}

// findInProperty is find for a property with a given type of a record.
func (f *lossFinder) findInProperty(name string, t *Type, first *Type, later *Type) *memberLoss {
	p := f.p
	kept := p.getTargetProperty(later, name)
	if kept == nil {
		return nil
	}
	if kept.optional && !p.acceptsUndefined(kept.t) {
		// It would be left out if it is `undefined`.
		t = p.c.withoutUndefined(t)
	}
	if t.flags&TypeFlagsNever != 0 {
		return nil
	}
	target := p.getTargetProperty(first, name)
	if target == nil {
		return newPropertyLoss(name)
	}
	return f.find(t, target.t, kept.t)
}

// findInFunction is find for functions.
func (f *lossFinder) findInFunction(source *Type, first *Type, later *Type) *memberLoss {
	p, c := f.p, f.p.c
	signature, a, b := p.getSingleSignature(source), p.getSingleSignature(first), p.getSingleSignature(later)
	if signature == nil || a == nil || b == nil || len(a.TypeParameters()) != 0 || len(b.TypeParameters()) != 0 {
		return nil
	}
	getSource := func(target *Signature) *Signature {
		if len(signature.TypeParameters()) == 0 {
			return signature
		}
		return c.instantiateSignatureInContextOf(signature, target, nil /*inferenceContext*/, c.compareTypesAssignable)
	}
	if result, first, later := c.getReturnTypeOfSignature(getSource(b)), c.getReturnTypeOfSignature(a), c.getReturnTypeOfSignature(b); everyType(first, isVoidOrNever) {
		if !everyType(result, isVoidOrNever) && !everyType(later, isVoidOrNever) {
			return &memberLoss{message: diagnostics.A_function_of_type_0_would_become_member_1_of_this_union_and_lose_its_result_which_the_later_member_2_keeps_Give_it_type_2_first_or_write_2_before_1}
		}
	} else if loss := f.find(result, first, later); loss != nil {
		return loss
	}
	count := max(c.getParameterCount(signature), c.getParameterCount(a), c.getParameterCount(b))
	for i := range count {
		passedFirst, passedLater := c.tryGetTypeAtPosition(a, i), c.tryGetTypeAtPosition(b, i)
		if passedFirst != nil && (i < c.getMinArgumentCount(a) && i >= c.getMinArgumentCount(b) || passedLater != nil && !c.isTypeAssignableTo(passedLater, passedFirst)) {
			return &memberLoss{message: diagnostics.A_function_of_type_0_would_become_member_1_of_this_union_and_could_no_longer_be_called_like_the_later_member_2_Give_it_type_2_first_or_write_2_before_1}
		}
		received := c.tryGetTypeAtPosition(signature, i)
		if received == nil || passedLater == nil {
			continue
		}
		if passedFirst == nil {
			return newArgumentLoss(c.getParameterNameAtPosition(signature, i))
		}
		if loss := f.findInArgument(received, passedFirst, passedLater); loss != nil {
			return loss
		}
	}
	return nil
}

func newArgumentLoss(name string) *memberLoss {
	return &memberLoss{
		message: diagnostics.A_function_of_type_0_would_become_member_1_of_this_union_and_no_longer_receive_3_which_the_later_member_2_passes_Give_it_type_2_first_or_write_2_before_1,
		name:    name,
	}
}

// findInArgument returns something that a function receives if its caller has a value of one type, but not if it has one of another
// type, or nil.
func (f *lossFinder) findInArgument(received *Type, first *Type, later *Type) *memberLoss {
	p, c := f.p, f.p.c
	received, first, later = p.normalize(received), p.normalize(first), p.normalize(later)
	if first == later || isPrimitiveConversionType(received) || isPrimitiveConversionType(later) || !f.enter(later, first, received) {
		return nil
	}
	if later.flags&TypeFlagsUnion != 0 {
		return core.FirstNonNil(later.Types(), func(t *Type) *memberLoss { return f.findInArgument(received, first, t) })
	}
	// The caller can pass the later type where the first one is expected, so this is what it becomes.
	for _, a := range f.chooseMembers(later, first) {
		for _, target := range f.chooseMembers(later, received) {
			if f.skipsGeneric(target, a, later) {
				continue
			}
			kind := p.kindOf(later)
			if kind != p.kindOf(a) || kind != p.kindOf(target) {
				continue
			}
			var loss *memberLoss
			switch kind {
			case valueKindRecord:
				for _, prop := range c.getPropertiesOfType(target) {
					own := p.getTargetProperty(later, prop.Name())
					if own == nil {
						continue
					}
					passed := p.getTargetProperty(a, prop.Name())
					if passed == nil {
						return newArgumentLoss(prop.Name())
					}
					loss = core.OrElse(loss, f.findInArgument(c.getNonMissingTypeOfSymbol(prop), passed.t, own.t))
				}
			case valueKindArray:
				for i := range p.getFixedLength(target, a, later) + 1 {
					element, passed, own := p.getElementTypeAt(target, i), p.getElementTypeAt(a, i), p.getElementTypeAt(later, i)
					if element != nil && passed != nil && own != nil {
						loss = core.OrElse(loss, f.findInArgument(element, passed, own))
					}
				}
			case valueKindFunction:
				signature, firstSignature, laterSignature := p.getSingleSignature(target), p.getSingleSignature(a), p.getSingleSignature(later)
				if signature != nil && firstSignature != nil && laterSignature != nil {
					loss = f.findInArgument(c.getReturnTypeOfSignature(signature), c.getReturnTypeOfSignature(firstSignature), c.getReturnTypeOfSignature(laterSignature))
				}
			}
			if loss != nil {
				return loss
			}
		}
	}
	return nil
}

// findLoss returns the first plan with a loss among the parts of a plan, or nil. What a type parameter with a union as its constraint
// loses isn't known yet, see ticket 202.
func (plan *conversionPlan) findLoss(seen map[*conversionPlan]bool) *conversionPlan {
	if plan == nil || seen[plan] {
		return nil
	}
	seen[plan] = true
	if plan.loss != nil {
		return plan
	}
	if plan.open && plan.kind == conversionPlanKindUnion {
		return nil
	}
	var found *conversionPlan
	plan.forEachPart(func(part *conversionPlan) {
		if found == nil {
			found = part.findLoss(seen)
		}
	})
	return found
}

// getProblemOfLoss returns the error for a loss in one of the parts of a plan, or nil if there is none.
func (p *conversionPlanner) getProblemOfLoss(plan *conversionPlan) *versionProblem {
	if p.env != nil || p.ignoresLoss {
		return nil
	}
	found := plan.findLoss(make(map[*conversionPlan]bool))
	if found == nil {
		return nil
	}
	loss := found.loss
	return &versionProblem{message: loss.message, args: []any{p.c.TypeToString(found.source), p.c.TypeToString(loss.first), p.c.TypeToString(loss.later), loss.name}}
}
