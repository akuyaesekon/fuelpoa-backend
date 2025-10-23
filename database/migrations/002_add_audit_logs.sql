-- Additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_fuel_transactions_station_date ON fuel_transactions(station_id, created_at);
CREATE INDEX IF NOT EXISTS idx_wallet_topups_status_date ON wallet_topups(status, created_at);
CREATE INDEX IF NOT EXISTS idx_cards_status_customer ON cards(status, customer_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_logs_user_date ON loyalty_logs(user_id, created_at);

-- Additional table for loyalty redemptions
CREATE TABLE IF NOT EXISTS loyalty_redemptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    points_redeemed INTEGER NOT NULL,
    monetary_value DECIMAL(15,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Additional table for system settings
CREATE TABLE IF NOT EXISTS system_settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert default settings
INSERT INTO system_settings (setting_key, setting_value, description) VALUES
('loyalty_points_per_hundred_litres', '10', 'Loyalty points awarded per 100 litres'),
('litres_threshold', '100', 'Litres threshold for loyalty points'),
('redemption_rate', '0.1', 'Monetary value per loyalty point (KES)'),
('min_topup_amount', '10', 'Minimum top-up amount (KES)'),
('max_topup_amount', '100000', 'Maximum top-up amount (KES)'),
('max_fuel_limit', '50000', 'Maximum fuel limit per card (KES)'),
('sms_enabled', 'true', 'Whether SMS notifications are enabled'),
('mpesa_enabled', 'true', 'Whether M-Pesa integration is enabled')
ON CONFLICT (setting_key) DO NOTHING;