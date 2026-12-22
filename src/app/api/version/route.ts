// Which commit this environment runs, so QA tools can check a change is deployed before testing it.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    sha: process.env.RAILWAY_GIT_COMMIT_SHA ?? null,
    env: process.env.RAILWAY_ENVIRONMENT_NAME ?? "local",
  });
}
