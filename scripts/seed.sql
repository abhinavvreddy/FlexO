-- Seed script for Gym Management System
-- This creates sample data for testing and development

-- Note: In production, use proper password hashing (bcrypt)
-- For this example, passwords are hashed versions of 'password123'
-- In real implementation, hash these server-side

-- Get role IDs
DO $$
DECLARE
  admin_role_id uuid;
  trainer_role_id uuid;
  member_role_id uuid;

  admin1_id uuid;
  admin2_id uuid;
  trainer_ids uuid[];
  member_ids uuid[];

  plan1_id uuid;
  plan2_id uuid;
  plan3_id uuid;

  i integer;
BEGIN
  -- Get role IDs
  SELECT id INTO admin_role_id FROM roles WHERE name = 'Admin';
  SELECT id INTO trainer_role_id FROM roles WHERE name = 'Trainer';
  SELECT id INTO member_role_id FROM roles WHERE name = 'Member';

  -- Create 2 Admins
  INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone)
  VALUES
    (admin_role_id, 'admin@gymflow.com', '$2a$10$rXKq7p7YLhP3P1xBqP3PZO7FZ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5u', 'Sarah', 'Johnson', '+1-555-0101'),
    (admin_role_id, 'admin2@gymflow.com', '$2a$10$rXKq7p7YLhP3P1xBqP3PZO7FZ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5u', 'Michael', 'Chen', '+1-555-0102')
  RETURNING id INTO admin1_id;

  -- Create 5 Trainers
  FOR i IN 1..5 LOOP
    INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone)
    VALUES (
      trainer_role_id,
      'trainer' || i || '@gymflow.com',
      '$2a$10$rXKq7p7YLhP3P1xBqP3PZO7FZ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5u',
      CASE i
        WHEN 1 THEN 'Alex'
        WHEN 2 THEN 'Jordan'
        WHEN 3 THEN 'Casey'
        WHEN 4 THEN 'Morgan'
        WHEN 5 THEN 'Taylor'
      END,
      'Trainer' || i,
      '+1-555-02' || LPAD(i::text, 2, '0')
    )
    RETURNING id INTO trainer_ids[i];
  END LOOP;

  -- Create trainer profiles
  INSERT INTO trainers (user_id, bio, certifications, availability)
  SELECT
    unnest(trainer_ids),
    'Experienced fitness professional dedicated to helping clients achieve their goals.',
    'ACE Certified Personal Trainer, CPR/AED Certified',
    '{"monday": "9am-5pm", "tuesday": "9am-5pm", "wednesday": "9am-5pm", "thursday": "9am-5pm", "friday": "9am-5pm"}'::jsonb;

  -- Create 50 Members
  FOR i IN 1..50 LOOP
    INSERT INTO users (role_id, email, password_hash, first_name, last_name, phone)
    VALUES (
      member_role_id,
      'member' || i || '@example.com',
      '$2a$10$rXKq7p7YLhP3P1xBqP3PZO7FZ5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5Z5u',
      'Member',
      'User' || i,
      '+1-555-03' || LPAD(i::text, 2, '0')
    )
    RETURNING id INTO member_ids[i];
  END LOOP;

  -- Create member profiles
  INSERT INTO members (user_id, emergency_contact_name, emergency_contact_phone, join_date, status)
  SELECT
    unnest(member_ids),
    'Emergency Contact',
    '+1-555-9999',
    CURRENT_DATE - (random() * 365)::int,
    CASE
      WHEN random() < 0.8 THEN 'Active'
      WHEN random() < 0.9 THEN 'Inactive'
      ELSE 'Frozen'
    END;

  -- Create 3 Membership Plans
  INSERT INTO membership_plans (name, duration_days, price, benefits)
  VALUES
    ('Monthly Basic', 30, 49.99, 'Access to gym facilities, locker room'),
    ('Quarterly Premium', 90, 129.99, 'Access to gym facilities, locker room, 2 personal training sessions/month, group classes'),
    ('Yearly Elite', 365, 449.99, 'Unlimited access, unlimited personal training, all group classes, nutrition consultation')
  RETURNING id INTO plan1_id, plan2_id, plan3_id;

  -- Assign memberships to active members
  INSERT INTO member_memberships (member_id, plan_id, start_date, end_date, is_active)
  SELECT
    m.id,
    (ARRAY[plan1_id, plan2_id, plan3_id])[floor(random() * 3 + 1)],
    CURRENT_DATE - (random() * 60)::int,
    CURRENT_DATE + (random() * 60 + 30)::int,
    true
  FROM members m
  WHERE m.status = 'Active'
  LIMIT 40;

  -- Assign trainers to some members
  INSERT INTO trainer_members (trainer_id, member_id)
  SELECT
    (SELECT id FROM trainers ORDER BY random() LIMIT 1),
    m.id
  FROM members m
  WHERE m.status = 'Active'
  ORDER BY random()
  LIMIT 25;

  -- Create sample attendance records (last 30 days)
  INSERT INTO attendance (member_id, trainer_id, checkin_time, checkout_time)
  SELECT
    m.id,
    CASE WHEN random() < 0.3 THEN (SELECT id FROM trainers ORDER BY random() LIMIT 1) ELSE NULL END,
    now() - (random() * interval '30 days'),
    now() - (random() * interval '30 days') + interval '1 hour' + (random() * interval '2 hours')
  FROM members m
  CROSS JOIN generate_series(1, floor(random() * 15 + 5)::int) n
  WHERE m.status = 'Active';

  -- Create invoices for active memberships
  INSERT INTO invoices (member_id, plan_id, amount, due_date, status)
  SELECT
    mm.member_id,
    mm.plan_id,
    mp.price,
    mm.start_date + interval '7 days',
    CASE
      WHEN random() < 0.7 THEN 'paid'
      WHEN random() < 0.9 THEN 'due'
      ELSE 'overdue'
    END
  FROM member_memberships mm
  JOIN membership_plans mp ON mm.plan_id = mp.id
  WHERE mm.is_active = true;

  -- Create payments for paid invoices
  INSERT INTO payments (invoice_id, amount, method, paid_at, reference)
  SELECT
    i.id,
    i.amount,
    (ARRAY['Credit Card', 'Debit Card', 'Cash', 'Bank Transfer'])[floor(random() * 4 + 1)],
    i.due_date - interval '1 day',
    'PAY-' || substr(md5(random()::text), 1, 8)
  FROM invoices i
  WHERE i.status = 'paid';

  -- Create equipment inventory
  INSERT INTO equipment (name, purchase_date, condition, next_maintenance_date)
  VALUES
    ('Treadmill 1', '2023-01-15', 'Good', CURRENT_DATE + 30),
    ('Treadmill 2', '2023-01-15', 'Good', CURRENT_DATE + 30),
    ('Elliptical 1', '2023-03-20', 'Excellent', CURRENT_DATE + 45),
    ('Elliptical 2', '2023-03-20', 'Good', CURRENT_DATE + 45),
    ('Stationary Bike 1', '2022-11-10', 'Fair', CURRENT_DATE + 15),
    ('Stationary Bike 2', '2022-11-10', 'Fair', CURRENT_DATE + 15),
    ('Rowing Machine', '2023-05-12', 'Excellent', CURRENT_DATE + 60),
    ('Cable Machine', '2022-08-20', 'Good', CURRENT_DATE + 30),
    ('Smith Machine', '2022-08-20', 'Good', CURRENT_DATE + 30),
    ('Leg Press', '2023-02-14', 'Excellent', CURRENT_DATE + 45),
    ('Bench Press', '2022-07-01', 'Good', CURRENT_DATE + 20),
    ('Dumbbells Set', '2022-06-15', 'Good', CURRENT_DATE + 90),
    ('Kettlebells Set', '2023-04-10', 'Excellent', CURRENT_DATE + 90),
    ('Battle Ropes', '2023-06-01', 'Excellent', CURRENT_DATE + 120),
    ('Squat Rack', '2022-09-15', 'Good', CURRENT_DATE + 30);

  -- Create maintenance logs
  INSERT INTO maintenance_logs (equipment_id, performed_on, notes)
  SELECT
    e.id,
    CURRENT_DATE - (random() * 180)::int,
    'Routine maintenance check - cleaned, lubricated, tested functionality'
  FROM equipment e
  WHERE random() < 0.6;

  -- Create fitness classes
  INSERT INTO classes (title, description, capacity, start_time, end_time, trainer_id)
  SELECT
    class_info.title,
    class_info.description,
    20,
    CURRENT_DATE + (n * interval '1 day') + class_info.time,
    CURRENT_DATE + (n * interval '1 day') + class_info.time + interval '1 hour',
    (SELECT id FROM trainers ORDER BY random() LIMIT 1)
  FROM generate_series(0, 13) n
  CROSS JOIN (
    VALUES
      ('Yoga Flow', 'Relaxing yoga session for all levels', '09:00'::time),
      ('HIIT Training', 'High-intensity interval training', '10:30'::time),
      ('Spin Class', 'Indoor cycling workout', '17:00'::time),
      ('Strength Training', 'Full body strength workout', '18:30'::time)
  ) AS class_info(title, description, time);

  -- Create class bookings
  INSERT INTO class_bookings (class_id, member_id, status)
  SELECT
    c.id,
    m.id,
    CASE
      WHEN c.start_time < now() THEN 'attended'
      WHEN random() < 0.9 THEN 'booked'
      ELSE 'cancelled'
    END
  FROM classes c
  CROSS JOIN LATERAL (
    SELECT id FROM members WHERE status = 'Active' ORDER BY random() LIMIT floor(random() * 15 + 5)::int
  ) m
  WHERE c.start_time > now() - interval '7 days';

END $$;