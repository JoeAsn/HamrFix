import pool from "../../../config/database.js";

const COLUMN_BY_FIELD = Object.freeze({
    name: "name",
    phone: "phone",
});

export async function findLocationByName(name) {
    const { rows } = await pool.query(
        "SELECT id FROM locations WHERE LOWER(name) = LOWER($1) LIMIT 1",
        [name]
    );
    return rows[0] ?? null;
}

export async function getAccountByUserId(userId) {
    const { rows } = await pool.query(
        `SELECT
            u.id,
            u.name AS "fullName",
            u.email,
            u.phone,
            u.photo,
            l.name AS area,
            CASE WHEN pp.user_id IS NULL THEN NULL ELSE jsonb_build_object(
                'profession', pp.profession,
                'overview', pp.overview,
                'contactPhone', pp.contact_phone,
                'telegram', pp.telegram,
                'photo', pp.professional_photo,
                'status', pp.status,
                'category', (
                    SELECT c.name
                    FROM professional_services AS ps
                    JOIN services AS s ON s.id = ps.service_id
                    JOIN categories AS c ON c.id = s.category_id
                    WHERE ps.professional_id = pp.user_id
                    LIMIT 1
                ),
                'services', COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'id', s.id::text,
                        'name', s.name,
                        'description', s.details
                    ) ORDER BY s.name)
                    FROM professional_services AS ps
                    JOIN services AS s ON s.id = ps.service_id
                    WHERE ps.professional_id = pp.user_id
                ), '[]'::jsonb),
                'areas', COALESCE((
                    SELECT jsonb_agg(jsonb_build_object(
                        'name', loc.name,
                        'isPrimary', psa.is_primary
                    ) ORDER BY psa.is_primary DESC, loc.name)
                    FROM professional_service_areas AS psa
                    JOIN locations AS loc ON loc.id = psa.location_id
                    WHERE psa.professional_id = pp.user_id
                ), '[]'::jsonb)
            ) END AS professional
         FROM users AS u
         LEFT JOIN locations AS l ON l.id = u.location_id
         LEFT JOIN professional_profiles AS pp ON pp.user_id = u.id
         WHERE u.id = $1`,
        [userId]
    );
    return rows[0] ?? null;
}

export async function updateResidentInfo({ userId, locationName, ...fields }){
    const assignments = [];
    const values = [];

    for (const [field, value] of Object.entries(fields)) {
        const column = COLUMN_BY_FIELD[field];
        if (!column) throw new Error(`Unsupported resident repository field: ${field}`);
        values.push(value);
        assignments.push(`${column} = $${values.length}`);
    }

    if (locationName !== undefined) {
        if (locationName === null) {
            assignments.push("location_id = NULL");
        } else {
            values.push(locationName);
            const locationParam = `$${values.length}`;
            assignments.push(`location_id = (SELECT id FROM locations WHERE LOWER(name) = LOWER(${locationParam}))`);
        }
    }

    values.push(userId);
    const { rows } = await pool.query(
        `UPDATE users AS u SET ${assignments.join(", ")} WHERE u.id = $${values.length}
         RETURNING u.id, u.name, u.email, u.phone, u.photo, u.location_id,
                   (SELECT l.name FROM locations AS l WHERE l.id = u.location_id) AS area`,
        values
    );
    return rows[0] ?? null;
}
