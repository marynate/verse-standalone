<h1><picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/verse-standalone-lockup-dark.svg">
  <img src="assets/verse-standalone-lockup-light.svg" alt="VerseStandalone" height="48">
</picture></h1>

An independently maintained distribution of Epic's Verse compiler and runtime, built from an Unreal Engine fork. Run and learn Verse without Unreal Editor or UEFN.

**Free · Windows x64 · CLI and interactive REPL**

[Website](https://marynate.github.io/verse-standalone/) · [VersePlayground](https://marynate.github.io/verse-standalone/playground/)

## Get started

Download the Windows ZIP from [GitHub Releases](https://github.com/marynate/verse-standalone/releases) and extract it. Open a terminal in the extracted folder.

**Start an interactive session (REPL):**

```bat
.\verse.exe
```

Type `.help` for commands or `.quit` to exit.

**Run a Verse file:**

```bat
.\verse.exe examples\learning\basics\arithmetic.verse
```

Replace the example path with your own `.verse` file to run your program.

## Benchmarks

Benchmark results: [VerseBench repository](https://github.com/marynate/versebench) · [Benchmark website](https://marynate.github.io/versebench/).

[![VerseBench comparison of eight workloads across ten runtimes, January 1, 2027](assets/benchmark-results.svg)](https://github.com/marynate/versebench/blob/47a91a127b3f1a597b87e48a9417627fc1f285bc/docs/results.json)

## License

Unreal Engine code is subject to the [Unreal Engine EULA](https://www.unrealengine.com/eula/unrealengine). License and third-party notices accompany the distribution. This is not an official Epic Games release.
