USE barberia;

INSERT INTO barbers (name, bio, avatar_url) VALUES
('Carlos', 'Especialista en fades y barba', 'https://picsum.photos/seed/carlos/200/200'),
('Ana', 'Cortes clásicos y peinados', 'https://picsum.photos/seed/ana/200/200'),
('Luis', 'Diseños y color', 'https://picsum.photos/seed/luis/200/200')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO services (name, duration_min, price_cents) VALUES
('Corte clásico', 30, 25000),
('Corte + Barba', 45, 40000),
('Afeitado tradicional', 30, 20000),
('Diseño + Corte', 60, 60000)
ON DUPLICATE KEY UPDATE name = VALUES(name);
