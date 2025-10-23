const { query } = require('../config/database');

class Station {
  static async create(stationData) {
    const { name, location, station_code } = stationData;
    
    const result = await query(
      `INSERT INTO stations (name, location, station_code) 
       VALUES ($1, $2, $3) RETURNING *`,
      [name, location, station_code]
    );
    
    return result.rows[0];
  }

  static async findAll(limit = 50, offset = 0) {
    const result = await query(
      'SELECT * FROM stations WHERE is_active = true ORDER BY name LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    
    const countResult = await query('SELECT COUNT(*) FROM stations WHERE is_active = true');
    
    return {
      stations: result.rows,
      total: parseInt(countResult.rows[0].count)
    };
  }

  static async findById(id) {
    const result = await query(
      'SELECT * FROM stations WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findByCode(stationCode) {
    const result = await query(
      'SELECT * FROM stations WHERE station_code = $1 AND is_active = true',
      [stationCode]
    );
    return result.rows[0];
  }

  static async update(id, updates) {
    const fields = Object.keys(updates);
    const setClause = fields.map((field, index) => `${field} = $${index + 2}`).join(', ');
    
    const result = await query(
      `UPDATE stations SET ${setClause} WHERE id = $1 RETURNING *`,
      [id, ...Object.values(updates)]
    );
    
    return result.rows[0];
  }

  static async deactivate(id) {
    const result = await query(
      'UPDATE stations SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = Station;