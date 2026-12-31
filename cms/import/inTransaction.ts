import type { Payload } from "payload";

type Request = { transactionID?: number | string };

/** Saves everything or nothing, so an import that failed halfway can be done again. */
export async function inTransaction<Result>(
  payload: Payload,
  save: (req: Request) => Promise<Result>,
): Promise<Result> {
  const transactionID = (await payload.db.beginTransaction()) ?? undefined;
  try {
    const result = await save({ transactionID });
    if (transactionID) await payload.db.commitTransaction(transactionID);
    return result;
  } catch (error) {
    if (transactionID) await payload.db.rollbackTransaction(transactionID);
    throw error;
  }
}
