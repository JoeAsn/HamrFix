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
