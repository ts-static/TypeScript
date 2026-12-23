package jsnum

import (
	"testing"

	"gotest.tools/v3/assert"
)

func TestNormalizeDecimal(t *testing.T) {
	t.Parallel()
	tests := []struct {
		text     string
		expected string
	}{
		{"0.0", "0"},
		{"-0.0", "0"},
		{"0e5", "0"},
		{"1.50", "1.5"},
		{".5", "0.5"},
		{"5.", "5"},
		{"-1.5", "-1.5"},
		{"08.5", "8.5"},
		{"10e-1", "1"},
		{"1E+2", "100"},
		{"1e20", "100000000000000000000"},
		{"1e21", "1e+21"},
		{"123456789012345678901.5", "123456789012345678901.5"},
		{"1234567890123456789012", "1.234567890123456789012e+21"},
		{"0.000001", "0.000001"},
		{"0.00000123", "0.00000123"},
		{"0.0000001", "1e-7"},
		{"0.10000000000000000001", "0.10000000000000000001"},
		{"1e999", "1e+999"},
		{"15e99999999999999999999", "1.5e+100000000000000000000"},
		{"1e", "1"},
	}
	for _, test := range tests {
		assert.Equal(t, NormalizeDecimal(test.text), test.expected, test.text)
	}
	// A number that isn't rounded is written as JavaScript does.
	for _, text := range []string{"0.1", "1.5", "1e20", "1e21", "1.5e300", "0.000001", "0.0000001", "0.00000123", "1.25e-7", "9007199254740991", "5e-324", "123456.789"} {
		assert.Equal(t, NormalizeDecimal(text), FromString(text).String(), text)
		assert.Equal(t, NormalizeDecimal("-"+text), FromString("-"+text).String(), text)
	}
}
