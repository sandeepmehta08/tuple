-- Sample shop: a small, made-up online store used by the demo and the tests.
CREATE TABLE customers (
  id serial PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  city text NOT NULL,
  password_hash text NOT NULL,
  signed_up date NOT NULL
);
CREATE TABLE products (
  id serial PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  price numeric(10, 2) NOT NULL,
  stock integer NOT NULL
);
CREATE TABLE orders (
  id serial PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES customers (id),
  status text NOT NULL,
  ordered_at timestamp NOT NULL
);
CREATE TABLE order_items (
  id serial PRIMARY KEY,
  order_id integer NOT NULL REFERENCES orders (id),
  product_id integer NOT NULL REFERENCES products (id),
  quantity integer NOT NULL,
  unit_price numeric(10, 2) NOT NULL
);

INSERT INTO products (name, category, price, stock) VALUES
  ('Notebook', 'Stationery', 120, 340), ('Gel pen pack', 'Stationery', 90, 510),
  ('Desk lamp', 'Home', 1450, 42), ('Coffee mug', 'Home', 350, 130), ('Wall clock', 'Home', 899, 8),
  ('Wireless mouse', 'Electronics', 799, 75), ('Keyboard', 'Electronics', 1899, 31), ('USB-C cable', 'Electronics', 299, 260),
  ('Backpack', 'Travel', 2199, 24), ('Water bottle', 'Travel', 499, 5);

INSERT INTO customers (name, email, city, password_hash, signed_up)
SELECT 'Customer ' || i, 'customer' || i || '@example.com',
       (ARRAY['Mumbai', 'Delhi', 'Bengaluru', 'Pune', 'Jaipur'])[1 + i % 5],
       'not-a-real-hash-' || i, date '2025-01-01' + (i * 7)
  FROM generate_series(1, 40) AS i;

INSERT INTO orders (customer_id, status, ordered_at)
SELECT 1 + (i * 7) % 40,
       CASE WHEN i % 10 = 0 THEN 'cancelled' WHEN i % 7 = 0 THEN 'pending' ELSE 'delivered' END,
       timestamp '2025-10-01 09:00' + (i * interval '14 hours')
  FROM generate_series(1, 300) AS i;

INSERT INTO order_items (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 1 + (o.id + n) % 3, p.price
  FROM orders o CROSS JOIN generate_series(1, 2) AS n JOIN products p ON p.id = 1 + (o.id * n * 3) % 10;
