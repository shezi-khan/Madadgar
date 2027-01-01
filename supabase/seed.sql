-- ============================================================================
-- MADADGAR — Development Category Seed (Safe taxonomy only)
-- Never seed fake providers, fake customer reviews, or fabricated ratings
-- into production.
-- ============================================================================

insert into public.service_categories (name, slug, description, icon, is_active, sort_order)
values
  ('Electrician', 'electrician', 'Wiring, circuit breakers, UPS/inverter setup, lighting, fans, and fault diagnosis.', 'zap', true, 1),
  ('Plumber', 'plumber', 'Pipe leaks, water motors, geysers, bathroom fittings, drainage, and tank repairs.', 'droplets', true, 2),
  ('AC & HVAC Mechanic', 'ac-hvac-mechanic', 'Split & inverter AC installation, gas servicing, cooling faults, and preventive maintenance.', 'wind', true, 3),
  ('Refrigerator & Washing Machine', 'refrigerator-washing-machine', 'Fridge compressor/cooling repair, automatic & semi-automatic washing machine servicing.', 'refrigerator', true, 4),
  ('Solar Technician', 'solar-technician', 'Solar panel mounting, hybrid inverter configuration, net-metering checks, and cleaning.', 'sun', true, 5),
  ('Carpenter', 'carpenter', 'Door locks, cabinets, wardrobes, kitchen woodwork, and furniture repair.', 'hammer', true, 6),
  ('Painter', 'painter', 'Interior and exterior wall painting, damp treatment, putty work, and wood polish.', 'paintbrush', true, 7),
  ('Mason & Tile Worker', 'mason-tile-worker', 'Floor and bathroom tiling, plaster repair, brickwork, waterproofing, and grouting.', 'layers', true, 8),
  ('Appliance Repair Technician', 'appliance-repair', 'Microwave, oven, water dispenser, kitchen hood, and small home appliance repair.', 'cpu', true, 9),
  ('General Handyman', 'general-handyman', 'Curtain rods, TV wall mounting, shelving, minor fixtures, and everyday household maintenance.', 'wrench', true, 10)
on conflict (slug) do nothing;
