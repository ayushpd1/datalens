-- startup_schema.sql

-- A comprehensive schema mimicking a SaaS Startup's main database

CREATE TABLE companies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    founded_date DATE,
    website VARCHAR(255),
    total_funding DECIMAL(15, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'member',
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    plan_name VARCHAR(100) NOT NULL,
    status VARCHAR(50) NOT NULL,
    billing_cycle VARCHAR(50) NOT NULL,
    monthly_rate DECIMAL(10, 2) NOT NULL,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
    amount DECIMAL(10, 2) NOT NULL,
    status VARCHAR(50) NOT NULL,
    due_date TIMESTAMP NOT NULL,
    paid_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE investors (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    investment_firm VARCHAR(255),
    contact_email VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE funding_rounds (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    round_type VARCHAR(50) NOT NULL, -- Seed, Series A, etc.
    amount DECIMAL(15, 2) NOT NULL,
    valuation DECIMAL(15, 2),
    round_date DATE NOT NULL
);

CREATE TABLE round_investors (
    id SERIAL PRIMARY KEY,
    funding_round_id INTEGER REFERENCES funding_rounds(id) ON DELETE CASCADE,
    investor_id INTEGER REFERENCES investors(id) ON DELETE SET NULL,
    contribution DECIMAL(15, 2) NOT NULL
);

CREATE TABLE product_features (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true 
);

CREATE TABLE feature_usage (
    id SERIAL PRIMARY KEY,
    company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
    feature_id INTEGER REFERENCES product_features(id) ON DELETE CASCADE,
    usage_count INTEGER DEFAULT 0,
    last_used TIMESTAMP
);

-- Insert dummy data
INSERT INTO companies (name, industry, founded_date, website, total_funding) VALUES 
('LaunchPad AI', 'Artificial Intelligence', '2023-01-15', 'https://launchpad-ai.example.com', 1500000.00),
('CloudSync SaaS', 'Cloud Infrastructure', '2022-06-10', 'https://cloudsync.example.com', 5000000.00),
('FinTech Solutions', 'Financial Technology', '2021-11-20', 'https://fintechsol.example.com', 12000000.00);

INSERT INTO users (company_id, email, first_name, last_name, role) VALUES 
(1, 'alice@launchpad-ai.com', 'Alice', 'Founder', 'admin'),
(1, 'bob@launchpad-ai.com', 'Bob', 'Engineer', 'member'),
(2, 'charlie@cloudsync.com', 'Charlie', 'CEO', 'admin'),
(3, 'david@fintechsol.com', 'David', 'CTO', 'admin');

INSERT INTO subscriptions (company_id, plan_name, status, billing_cycle, monthly_rate, start_date) VALUES 
(1, 'Pro Tier', 'active', 'monthly', 99.00, '2023-05-01'),
(2, 'Enterprise', 'active', 'annual', 500.00, '2022-07-01'),
(3, 'Enterprise Plus', 'active', 'annual', 1000.00, '2022-01-01');

INSERT INTO invoices (subscription_id, amount, status, due_date, paid_date) VALUES 
(1, 99.00, 'paid', '2023-06-01', '2023-05-28'),
(2, 6000.00, 'paid', '2023-07-01', '2023-06-15'),
(3, 12000.00, 'pending', '2024-01-01', NULL);

INSERT INTO investors (name, investment_firm, contact_email) VALUES 
('Jane Doe', 'Sequoia Capital', 'jane.doe@example.com'),
('John Smith', 'Andreessen Horowitz', 'john.smith@example.com'),
('Alex Johnson', 'Y Combinator', 'alex.j@example.com');

INSERT INTO funding_rounds (company_id, round_type, amount, valuation, round_date) VALUES 
(1, 'Seed', 1500000.00, 10000000.00, '2023-04-10'),
(2, 'Series A', 5000000.00, 30000000.00, '2023-02-15'),
(3, 'Series B', 12000000.00, 100000000.00, '2022-11-20');

INSERT INTO round_investors (funding_round_id, investor_id, contribution) VALUES 
(1, 3, 1500000.00),
(2, 1, 3000000.00),
(2, 2, 2000000.00),
(3, 2, 12000000.00);

INSERT INTO product_features (name, description) VALUES 
('AI Dashboard', 'Advanced AI analytics and reporting.'),
('SSO Integration', 'Single Sign-On using OKTA/SAML.'),
('API Access', 'Full access to internal REST APIs.');

INSERT INTO feature_usage (company_id, feature_id, usage_count, last_used) VALUES 
(1, 1, 150, '2023-10-01 10:00:00'),
(2, 2, 45, '2023-10-02 11:30:00'),
(3, 3, 10000, '2023-10-05 14:15:00');
