import pool from "../../../config/database.js";
import ErrorAPI from "../../../shared/errors/AppError.js";

export async function upsertProfessionalProfile({ userId, profession, overview, contactPhone, telegram, category, services, areas, status }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let categoryId = null;
    if (services.length > 0) {
      const categoryResult = await client.query(
        "SELECT id FROM categories WHERE LOWER(name) = LOWER($1)",
        [category]
      );
      categoryId = categoryResult.rows[0]?.id;
      if (!categoryId) throw new ErrorAPI("Choose a category that exists.", 400);
    }

    const { rows } = await client.query(
      `INSERT INTO professional_profiles
         (user_id, profession, overview, contact_phone, telegram, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id) DO UPDATE SET
         profession = EXCLUDED.profession,
         overview = EXCLUDED.overview,
         contact_phone = EXCLUDED.contact_phone,
         telegram = EXCLUDED.telegram,
         status = EXCLUDED.status
       RETURNING user_id, profession, overview, contact_phone, telegram, status`,
      [userId, profession, overview, contactPhone, telegram, status]
    );

    const serviceIds = [];
    for (const service of services) {
      const serviceResult = await client.query(
        `INSERT INTO services (category_id, name, details)
         VALUES ($1, $2, $3)
         ON CONFLICT (category_id, name) DO UPDATE SET details = EXCLUDED.details
         RETURNING id`,
        [categoryId, service.name, service.details]
      );
      serviceIds.push(serviceResult.rows[0].id);
    }

    await client.query("DELETE FROM professional_services WHERE professional_id = $1", [userId]);
    await client.query(
      `INSERT INTO professional_services (professional_id, service_id)
       SELECT $1, UNNEST($2::bigint[])`,
      [userId, serviceIds]
    );

    const areaIds = [];
    for (const area of areas) {
      const areaResult = await client.query(
        "SELECT id FROM locations WHERE LOWER(name) = LOWER($1)",
        [area.name]
      );
      if (!areaResult.rows[0]) throw new ErrorAPI(`Unknown sub-city: ${area.name}.`, 400);
      areaIds.push({ id: areaResult.rows[0].id, isPrimary: area.isPrimary });
    }

    await client.query("DELETE FROM professional_service_areas WHERE professional_id = $1", [userId]);
    for (const area of areaIds) {
      await client.query(
        `INSERT INTO professional_service_areas (professional_id, location_id, is_primary)
         VALUES ($1, $2, $3)`,
        [userId, area.id, area.isPrimary]
      );
    }

    await client.query("COMMIT");
    return rows[0] ?? null;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
