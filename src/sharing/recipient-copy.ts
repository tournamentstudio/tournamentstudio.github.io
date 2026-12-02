import type { Tournament } from "../domain/types";
import { parseTournament } from "../domain/validate";
import {
  decodeCode,
  hashDocument,
  importArchive,
  publicProjection,
} from "./index";

export async function readRecipientCopy(
  file: File,
  secret?: string,
): Promise<Tournament> {
  if (file.size > 12 * 1024 * 1024)
    throw new Error("Files must be smaller than 12 MB.");
  if (!/\.(tourney|json|txt)$/i.test(file.name))
    throw new Error("Choose a .tourney, JSON, or text file.");
  if (/\.tourney$/i.test(file.name))
    return importArchive(await file.arrayBuffer(), secret);
  let value = (await file.text()).trim();
  if (value.startsWith("{")) return parseTournament(value);
  if (value.includes("#/open/"))
    value = decodeURIComponent(value.split("#/open/")[1]);
  return decodeCode(value, secret);
}

export async function verifyRecipientCopy(
  current: Tournament,
  reference: Tournament,
  savedBase: Tournament,
  privateData: boolean,
) {
  if (reference.id !== current.id || reference.id !== savedBase.id)
    throw new Error("Choose an earlier copy of this tournament.");
  if (
    reference.revision < 1 ||
    reference.revision >= current.revision ||
    reference.revision !== savedBase.revision
  )
    throw new Error("Choose an earlier saved revision of this tournament.");
  const hash = await hashDocument(reference);
  if (
    hash !==
    (await hashDocument(privateData ? savedBase : publicProjection(savedBase)))
  )
    throw new Error(
      "This copy differs from the saved revision or selected privacy. Check the privacy choice or send a full snapshot.",
    );
  return { revision: reference.revision, hash, updatedAt: reference.updatedAt };
}
