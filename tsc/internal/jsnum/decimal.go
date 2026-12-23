package jsnum

import (
	"math/big"
	"strings"
)

// NormalizeDecimal writes a decimal literal without separators as JavaScript prints a number, but with every digit. So two
// texts give the same result if they are the same number, and the result equals Number.String if the number isn't rounded.
// It has the same rules as `decimal` in compiler/staticruntime.mjs.
func NormalizeDecimal(text string) string {
	text, negative := strings.CutPrefix(text, "-")
	text, exponentText, hasExponent := strings.Cut(strings.ToLower(text), "e")
	whole, fraction, _ := strings.Cut(text, ".")
	digits := strings.TrimLeft(whole+fraction, "0")
	if strings.Trim(digits, "0") == "" {
		return "0"
	}
	// The position of the decimal point in the digits.
	point := big.NewInt(int64(len(digits) - len(fraction)))
	if hasExponent {
		exponent, ok := new(big.Int).SetString(exponentText, 10)
		if !ok {
			// The scanner has reported a missing exponent.
			exponent = new(big.Int)
		}
		point.Add(point, exponent)
	}
	digits = strings.TrimRight(digits, "0")
	sign := ""
	if negative {
		sign = "-"
	}
	if point.Cmp(big.NewInt(-6)) <= 0 || point.Cmp(big.NewInt(21)) > 0 {
		exponent := new(big.Int).Sub(point, big.NewInt(1)).String()
		if point.Sign() > 0 {
			exponent = "+" + exponent
		}
		if len(digits) > 1 {
			digits = digits[:1] + "." + digits[1:]
		}
		return sign + digits + "e" + exponent
	}
	length := int(point.Int64())
	switch {
	case length <= 0:
		return sign + "0." + strings.Repeat("0", -length) + digits
	case length < len(digits):
		return sign + digits[:length] + "." + digits[length:]
	}
	return sign + digits + strings.Repeat("0", length-len(digits))
}
