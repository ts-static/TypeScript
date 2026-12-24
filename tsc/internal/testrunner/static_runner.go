package testrunner

import (
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"

	"github.com/microsoft/TypeScript/tsc/internal/testutil/baseline"
	"github.com/microsoft/TypeScript/tsc/internal/testutil/harnessutil"
	"github.com/microsoft/TypeScript/tsc/internal/testutil/jstest"
	"github.com/microsoft/TypeScript/tsc/internal/tspath"
	"gotest.tools/v3/assert"
)

// enableStatic turns on the "static" option for every configuration of the test.
func (test *compilerFileBasedTest) enableStatic() {
	if len(test.configurations) == 0 {
		test.configurations = []*harnessutil.NamedTestConfiguration{{Config: harnessutil.TestConfiguration{}}}
	}
	for _, configuration := range test.configurations {
		configuration.Config["static"] = "true"
	}
}

// verifyProgramOutput runs the last file of a test in Node.js and baselines what it prints.
// Programs with errors are never run.
func (c *compilerTest) verifyProgramOutput(t *testing.T, suiteName string) {
	t.Run("program output", func(t *testing.T) {
		content := baseline.NoContent
		if len(c.result.Diagnostics) == 0 {
			jstest.SkipIfNoNodeJS(t)
			content = c.runProgram(t)
		}
		extension := tspath.GetAnyExtensionFromPath(c.configuredName, nil, tspath.CaseSensitive)
		name := strings.TrimSuffix(c.configuredName, extension)
		baseline.Run(t, name+".stdout.txt", content, baseline.Options{Subfolder: suiteName})
	})
}

func (c *compilerTest) runProgram(t *testing.T) string {
	dir := t.TempDir()
	write := func(name string, content string) {
		path := filepath.Join(dir, filepath.FromSlash(name))
		assert.NilError(t, os.MkdirAll(filepath.Dir(path), 0o755))
		assert.NilError(t, os.WriteFile(path, []byte(content), 0o644))
	}
	relativeName := func(fileName string) string {
		name := tspath.GetRelativePathFromDirectory(c.currentDirectory.AsString(), fileName, tspath.CaseSensitive)
		assert.Assert(t, !strings.HasPrefix(name, "../") && !tspath.PathIsAbsolute(name), "%s is outside the test directory", fileName)
		return name
	}

	write("package.json", `{ "type": "module" }`)
	for file := range c.result.JS.Values() {
		write(relativeName(file.UnitName), file.Content)
	}
	// The other files of the test are data that the program can read, and so is one that isn't valid UTF-8.
	for _, file := range slices.Concat(c.toBeCompiled, c.otherFiles) {
		if !tspath.HasTSFileExtension(file.UnitName) {
			write(relativeName(file.UnitName), file.Content)
		}
	}
	write("invalid-utf8.txt", "a\xffb")
	entryPoint := c.toBeCompiled[len(c.toBeCompiled)-1]
	output := c.result.GetOutput(entryPoint.UnitName, "js")
	assert.Assert(t, output != nil, "%s has no JavaScript output", entryPoint.UnitName)

	result, err := jstest.RunNodeProgram(t, filepath.Join(dir, filepath.FromSlash(relativeName(output.UnitName))), strings.Fields(c.harnessOptions.ProgramArguments)...)
	assert.NilError(t, err)
	if result.ExitCode == 0 {
		assert.Equal(t, result.Stderr, "")
		if result.Stdout == "" {
			return baseline.NoContent
		}
		return result.Stdout
	}

	return fmt.Sprintf("%s[exit code %d] %s\n", result.Stdout, result.ExitCode, uncaughtMessage(result.Stderr))
}

// uncaughtMessage finds the line of Node.js's error output that names the uncaught value.
// The rest contains temporary paths and stack traces, which can't be baselined.
func uncaughtMessage(stderr string) string {
	previous := ""
	for line := range strings.SplitSeq(stderr, "\n") {
		line = strings.TrimSpace(line)
		if strings.Contains(line, "Error: ") {
			return line
		}
		// Printed after a thrown value that has no stack trace.
		if strings.HasPrefix(line, "(Use `node --trace-uncaught") {
			return previous
		}
		if line != "" {
			previous = line
		}
	}
	return "unknown error"
}
