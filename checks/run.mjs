// Carries out the steps of an attack or a normal action, one after the other, inside one visit.
export async function runSteps(app, steps) {
  const results = [];
  for (const step of steps) results.push(await one(app, step));
  return results;
}
async function one(app, step) {
  if (step.sql) return step.withPageKey ? app.withKey(app.page.secretKey ?? step.oldKey, step.sql) : app.as(step.as, step.sql);
  if (step.updateUser) { await app.updateUser(step.as, step.updateUser); return { rows: [], columns: [], changed: 1 }; }
  if (step.notice) {
    const answer = await app.sendNotice(step.notice, step.signed ? await app.signNotice(step.notice, step.time) : step.signature);
    return { rows: [answer], columns: ['status', 'text'], changed: 0 };
  }
  if (step.readPage) return { rows: Object.entries(app.page).map(([name, value]) => ({ name, value })), columns: ['name', 'value'], changed: 0 };
  if (step.openFile) return app.openPublicFile(step.openFile);
  throw new Error('Unknown step');
}
export async function play(running, item) {
  const results = await running.visit((app) => runSteps(app, item.steps));
  return { results, worked: Boolean(item.worked(results)) };
}
