export async function saveRecords(items, update, merge, onProgress) {
  const saved = new Map();
  const failed = [];
  let firstError;
  // Keep the request count bounded for large selections.
  for (let i = 0; i < items.length; i += 4) {
    await Promise.all(items.slice(i, i + 4).map(async item => {
      try {
        const result = await update(item.id, item.patch);
        if (String(result?._id) !== String(item.id) ||
          Object.entries(item.patch).some(([key, value]) => (result[key] ?? '') !== value)) {
          throw new Error('The server did not confirm the requested value.');
        }
        saved.set(item.id, result);
      } catch (error) {
        firstError ||= item.label + ' — ' + error.message;
        failed.push(item.id);
      }
    }));
    onProgress((saved.size + failed.length) + '/' + items.length);
  }
  merge(saved, failed);
  if (failed.length) throw new Error(saved.size + ' saved, ' + failed.length + ' failed. Only failed records remain selected. ' + firstError);
}
