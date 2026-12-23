package fourslash_test

import (
	"testing"

	"github.com/microsoft/TypeScript/tsc/internal/fourslash"
	"github.com/microsoft/TypeScript/tsc/internal/testutil"
)

func TestQuickInfoStaticDouble(t *testing.T) {
	t.Parallel()
	defer testutil.RecoverAndFail(t, "Panic on fourslash test")
	const content = `// @static: true
const /*inferred*/x = 1.5 / 2.5;
const /*annotated*/xs: /*type*/double[] = [x];
const /*function*/f = (v: double | string, ...rest: double[]) => match(v, (s: string) => rest./*library*/length, d => /*narrowed*/d);
type /*alias*/Alias = double;
const /*literal*/one = 1.5;
const /*wholeDouble*/three = 3.0;
const /*bigint*/n = 3;`
	f, done := fourslash.NewFourslash(t, nil /*capabilities*/, content)
	defer done()
	f.VerifyBaselineHover(t)
}
