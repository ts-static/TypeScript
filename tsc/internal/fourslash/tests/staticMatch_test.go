package fourslash_test

import (
	"testing"

	"github.com/microsoft/TypeScript/tsc/internal/fourslash"
	"github.com/microsoft/TypeScript/tsc/internal/testutil"
)

func TestStaticMatch(t *testing.T) {
	t.Parallel()
	defer testutil.RecoverAndFail(t, "Panic on fourslash test")
	const content = `// @static: true
declare const v: string | double | undefined;
const /*result*/result = /*match*/match(v, (/*annotated*/s: string) => s.length, /*rest*/rest => /*use*/rest);
match(/*value*/v, /*handler*/(s: string) => s, r => { r/*inside*/; });
match(v, /*missing*/`
	f, done := fourslash.NewFourslash(t, nil /*capabilities*/, content)
	defer done()
	f.VerifyBaselineHover(t)
	f.VerifyBaselineSignatureHelp(t)
	f.GoToMarker(t, "missing")
	f.Insert(t, "(s: \"a\") => s.)")
	f.VerifyBaselineNonSuggestionDiagnostics(t)
}
