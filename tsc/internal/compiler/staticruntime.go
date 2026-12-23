package compiler

import (
	_ "embed"
	"strings"

	"github.com/microsoft/TypeScript/tsc/internal/ast"
	"github.com/microsoft/TypeScript/tsc/internal/core"
	"github.com/microsoft/TypeScript/tsc/internal/diagnostics"
	"github.com/microsoft/TypeScript/tsc/internal/tspath"
)

// The JavaScript of the ts-static library, for everything that JavaScript doesn't have itself. It is written next to the
// output if a file needs it. It is always an ES module, which files that are emitted as CommonJS can load as well.
//
//go:embed staticruntime.mjs
var staticRuntime string

const staticRuntimeFileName = "ts-static-runtime.mjs"

type staticRuntimeHost interface {
	Options() *core.CompilerOptions
	CommonSourceDirectory() tspath.RootedDirectoryPath
}

func getStaticRuntimePath(host staticRuntimeHost) tspath.RootedFilePath {
	directory := host.Options().OutDir
	if directory == "" {
		directory = host.CommonSourceDirectory()
	}
	return directory.ResolveFile(staticRuntimeFileName)
}

// useStaticRuntime returns the module specifier with which the emitted file imports the runtime.
func (e *emitter) useStaticRuntime() string {
	e.usesStaticRuntime = true
	return tspath.EnsurePathIsNonModuleName(tspath.GetRelativePathFromDirectory(
		e.paths.JsFilePath().Directory().AsString(),
		getStaticRuntimePath(e.host).AsString(),
		e.host.CaseSensitivity(),
	))
}

func (e *emitter) emitStaticRuntime(path tspath.RootedFilePath) *EmitResult {
	if !e.forceEmit && e.host.IsEmitBlocked(path) {
		return &EmitResult{EmitSkipped: true}
	}
	text := strings.ReplaceAll(staticRuntime, "\n", e.host.Options().NewLine.GetNewLineCharacter())
	if err := e.writeText(path, text, &WriteFileData{}); err != nil {
		return &EmitResult{Diagnostics: []*ast.Diagnostic{ast.NewCompilerDiagnostic(diagnostics.Could_not_write_file_0_Colon_1, path, err.Error())}}
	}
	return &EmitResult{EmittedFiles: []tspath.RootedFilePath{path}}
}
