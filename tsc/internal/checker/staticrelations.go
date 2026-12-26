package checker

import (
	"slices"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/collections"
	"github.com/microsoft/TypeScript/tsc/internal/core"
)

// Rules for comparing types that ts-static adds to the ones of relater.go.

// The combinations of typeRelatedToDiscriminatedType don't include that an optional property is missing. In ts-static, some
// constituent of the target has to accept the source without it, too: `{ y?: true }` isn't related to
// `{ y: true } | { x: null; y?: string }`, because neither accepts `{}`.
func (r *Relater) missingDiscriminantsRelatedTo(source *Type, target *Type, properties []*ast.Symbol, propertyTypes [][]*Type, excludedProperties collections.Set[string]) Ternary {
	// If no constituent requires a property, those that accept one of its types also accept that it is missing.
	canBeMissing := core.Map(properties, func(property *ast.Symbol) bool {
		return property.Flags()&ast.SymbolFlagsOptional != 0 && core.Some(target.Types(), func(t *Type) bool {
			targetProperty := r.c.getPropertyOfType(t, property.Name())
			return targetProperty != nil && targetProperty.Flags()&ast.SymbolFlagsOptional == 0
		})
	})
	if !slices.Contains(canBeMissing, true) {
		return TernaryTrue
	}
	numCombinations := 1
	for i, types := range propertyTypes {
		numCombinations *= len(types) + core.IfElse(canBeMissing[i], 1, 0)
		if numCombinations > 1000 {
			return TernaryFalse
		}
	}
	// Reports whether a combination that starts with the choices made so far is related. The candidates accept these choices.
	var relate func(index int, candidates []*Type, isMissing bool) Ternary
	relate = func(index int, candidates []*Type, isMissing bool) Ternary {
		if len(candidates) == 0 {
			return TernaryFalse
		}
		if index == len(properties) {
			if !isMissing {
				// This combination has already been compared.
				return TernaryTrue
			}
			for _, t := range candidates {
				if related := r.nonDiscriminantsRelatedTo(source, t, excludedProperties); related != TernaryFalse {
					return related
				}
			}
			return TernaryFalse
		}
		property := properties[index]
		result := TernaryTrue
		if canBeMissing[index] {
			result &= relate(index+1, core.Filter(candidates, func(t *Type) bool {
				targetProperty := r.c.getPropertyOfType(t, property.Name())
				return targetProperty == nil || targetProperty.Flags()&ast.SymbolFlagsOptional != 0
			}), true /*isMissing*/)
		}
		for _, propertyType := range propertyTypes[index] {
			if result == TernaryFalse {
				return result
			}
			result &= relate(index+1, core.Filter(candidates, func(t *Type) bool {
				targetProperty := r.c.getPropertyOfType(t, property.Name())
				// The conversion drops a property that the target doesn't declare.
				return targetProperty == nil || targetProperty == property ||
					r.propertyRelatedTo(source, target, property, targetProperty, func(*ast.Symbol) *Type { return propertyType }, false /*reportErrors*/, IntersectionStateNone, true /*skipOptional*/) != TernaryFalse
			}), isMissing)
		}
		return result
	}
	return relate(0, target.Types(), false /*isMissing*/)
}

func (r *Relater) tuplesIdenticalTo(source *Type, target *Type) Ternary {
	if !slices.EqualFunc(source.TargetTupleType().elementInfos, target.TargetTupleType().elementInfos, func(s, t TupleElementInfo) bool { return s.flags == t.flags }) {
		return TernaryFalse
	}
	result := TernaryTrue
	targetTypes := r.c.getTypeArguments(target)
	for i, sourceType := range r.c.getTypeArguments(source)[:len(source.TargetTupleType().elementInfos)] {
		result &= r.isRelatedTo(sourceType, targetTypes[i], RecursionFlagsBoth, false /*reportErrors*/)
		if result == TernaryFalse {
			break
		}
	}
	return result
}
