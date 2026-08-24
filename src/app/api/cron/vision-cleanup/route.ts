// Apex Vision v1 — cron diário que deleta objects do bucket vision-uploads
// com mais de 24h. Imagem fica armazenada apenas o tempo necessário pra
// re-debug se algo falhar; hash SHA-256 permanece pra audit.
//
// Schedule: 0 4 * * * (4am UTC = 1am BR)
// Header obrigatório: x-cron-secret = CRON_SECRET env

import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";

export const maxDuration = 60;
export const runtime = "nodejs";

const CUTOFF_HOURS = 24;
const BATCH_SIZE = 100;

interface StorageObject {
  name: string;
  created_at: string;
}

export async function GET(req: Request): Promise<NextResponse> {
  // Fail-closed auth: se CRON_SECRET não está configurado, retorna 500
  // (não 401 — admin precisa saber pra setar). Comparação timing-safe.
  const expected = process.env.CRON_SECRET;
  if (!expected) {
    return NextResponse.json({ error: "server_misconfigured" }, { status: 500 });
  }
  const headerSecret =
    req.headers.get("x-cron-secret") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  const a = Buffer.from(headerSecret);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - CUTOFF_HOURS * 60 * 60 * 1000);
  let totalDeleted = 0;
  let mealPhotosDeleted = 0;
  const errors: string[] = [];

  // Lista o bucket inteiro de forma paginada — vision-uploads é privado
  // e raramente terá > 1000 objects em produção (cleanup diário).
  // storage.list retorna 100 por default, paginamos via offset.
  let offset = 0;
  let hasMore = true;
  const toDelete: string[] = [];

  while (hasMore) {
    const { data: list, error } = await admin.storage
      .from("vision-uploads")
      .list("", { limit: BATCH_SIZE, offset, sortBy: { column: "created_at", order: "asc" } });

    if (error) {
      errors.push(`list_failed: ${error.message}`);
      break;
    }
    if (!list || list.length === 0) {
      hasMore = false;
      break;
    }

    // storage.list em path "" retorna pseudo-folders (patient_ids). Precisamos
    // recursar dentro de cada uma pra pegar os files reais.
    for (const folder of list) {
      // folder.name é o patient_id (uuid)
      const { data: filesInFolder } = await admin.storage
        .from("vision-uploads")
        .list(folder.name, { limit: BATCH_SIZE, sortBy: { column: "created_at", order: "asc" } });
      if (!filesInFolder) continue;
      for (const file of filesInFolder as StorageObject[]) {
        const createdAt = new Date(file.created_at);
        if (createdAt < cutoff) {
          toDelete.push(`${folder.name}/${file.name}`);
        }
      }
    }

    offset += list.length;
    hasMore = list.length === BATCH_SIZE;
  }

  // Deleta em batches de 100
  while (toDelete.length > 0) {
    const batch = toDelete.splice(0, BATCH_SIZE);
    const { error } = await admin.storage.from("vision-uploads").remove(batch);
    if (error) {
      errors.push(`remove_batch_failed: ${error.message}`);
    } else {
      totalDeleted += batch.length;
    }
  }

  const mealPhotosToCheck = await collectOldStoragePaths(admin, "meal-photos", cutoff, errors);
  while (mealPhotosToCheck.length > 0) {
    const batch = mealPhotosToCheck.splice(0, BATCH_SIZE);
    const { data: referenced, error: refError } = await admin
      .from("food_logs")
      .select("photo_path")
      .in("photo_path", batch);
    if (refError) {
      errors.push(`meal_photos_ref_lookup_failed: ${refError.message}`);
      continue;
    }

    const referencedPaths = new Set((referenced ?? []).map((row) => row.photo_path).filter(Boolean));
    const orphaned = batch.filter((path) => !referencedPaths.has(path));
    if (orphaned.length === 0) continue;

    const { error } = await admin.storage.from("meal-photos").remove(orphaned);
    if (error) {
      errors.push(`meal_photos_remove_failed: ${error.message}`);
    } else {
      mealPhotosDeleted += orphaned.length;
    }
  }

  await admin.from("apex_audit").insert({
    scope: "vision",
    tool_name: "vision_cleanup_cron",
    tool_input: {
      cutoff_hours: CUTOFF_HOURS,
      deleted: totalDeleted,
      meal_photos_deleted: mealPhotosDeleted,
      errors_count: errors.length,
    },
    success: errors.length === 0,
  });

  return NextResponse.json({
    ok: errors.length === 0,
    deleted: totalDeleted,
    meal_photos_deleted: mealPhotosDeleted,
    errors: errors.length > 0 ? errors : undefined,
  });
}

async function collectOldStoragePaths(
  admin: ReturnType<typeof createAdminClient>,
  bucket: string,
  cutoff: Date,
  errors: string[],
): Promise<string[]> {
  const paths: string[] = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data: folders, error } = await admin.storage
      .from(bucket)
      .list("", { limit: BATCH_SIZE, offset, sortBy: { column: "created_at", order: "asc" } });

    if (error) {
      errors.push(`${bucket}_list_failed: ${error.message}`);
      break;
    }
    if (!folders || folders.length === 0) break;

    for (const folder of folders) {
      const { data: filesInFolder, error: folderError } = await admin.storage
        .from(bucket)
        .list(folder.name, { limit: BATCH_SIZE, sortBy: { column: "created_at", order: "asc" } });
      if (folderError) {
        errors.push(`${bucket}_folder_list_failed: ${folder.name}: ${folderError.message}`);
        continue;
      }
      for (const file of (filesInFolder ?? []) as StorageObject[]) {
        if (new Date(file.created_at) < cutoff) {
          paths.push(`${folder.name}/${file.name}`);
        }
      }
    }

    offset += folders.length;
    hasMore = folders.length === BATCH_SIZE;
  }

  return paths;
}
