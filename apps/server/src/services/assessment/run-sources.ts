import type { DataSource, ResolvedCompany, SourceResult } from "@tunic/models";

export async function runSources(
  company: ResolvedCompany,
  sources: DataSource[],
): Promise<SourceResult[]> {
  const sourcePromises = sources.map((source) =>
    Promise.race([
      source.run(company),
      new Promise<SourceResult>((resolve) =>
        setTimeout(
          () => resolve({ source: source.name, status: "timeout", raw: null }),
          source.timeoutMs,
        ),
      ),
    ]),
  );

  const settled = await Promise.allSettled(sourcePromises);

  return settled.map((result, i) => {
    if (result.status === "fulfilled") {
      return result.value;
    }
    return { source: sources[i].name, status: "error" as const, raw: null };
  });
}
