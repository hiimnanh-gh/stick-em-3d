import type { AssemblyDocument, PartDefinition } from '../schema/types';
import { validateAssembly } from '../schema/validator';
import type { AssemblySnapshot } from './assemblyModel';

export function serializeAssembly(snapshot: AssemblySnapshot, version: string | number = '1.0'): string {
  // The file schema represents whole versions such as '1.0' by the integer 1.
  const schemaVersion = Number(version);
  if (!Number.isSafeInteger(schemaVersion) || schemaVersion < 1 ||
      (typeof version === 'string' && !/^\d+(?:\.0+)?$/.test(version))) {
    throw new RangeError('Assembly version must represent a positive integer');
  }
  const document: AssemblyDocument = { version: schemaVersion, parts: snapshot.parts, joints: snapshot.joints };
  return JSON.stringify(document, null, 2);
}

export type DeserializeResult =
  | { ok: true; document: AssemblyDocument }
  | { ok: false; errors: string[] };

export function deserializeAssembly(
  jsonText: string,
  catalogMap: ReadonlyMap<string, PartDefinition>,
  legacyAliases?: ReadonlyMap<string, string>,
): DeserializeResult {
  let document: unknown;
  try {
    document = JSON.parse(jsonText);
  } catch (error) {
    return { ok: false, errors: ['Invalid JSON syntax: ' + String(error)] };
  }
  // Rewrite only part IDs on the freshly parsed document, before reference validation.
  if (legacyAliases && document && typeof document === 'object' &&
      'parts' in document && Array.isArray(document.parts)) {
    for (const part of document.parts) {
      if (part && typeof part === 'object' && typeof part.partId === 'string') {
        part.partId = legacyAliases.get(part.partId) ?? part.partId;
      }
    }
  }
  if (!validateAssembly(document, [...catalogMap.values()])) {
    return { ok: false, errors: ['Invalid assembly structure, part ID, or joint reference.'] };
  }
  const missing = document.parts.find(part => !catalogMap.has(part.partId));
  if (missing) return { ok: false, errors: ['Unknown catalog part ID: ' + missing.partId] };
  return { ok: true, document };
}
