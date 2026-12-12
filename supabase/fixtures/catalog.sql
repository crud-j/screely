-- Disposable fixtures for the local browser catalog test.
INSERT INTO public.apps (slug, name, summary, description, status)
SELECT
    'phase2-qa-app-' || lpad(i::text, 2, '0'),
    'Catalog QA App ' || lpad(i::text, 2, '0'),
    'A disposable catalog entry.',
    'This published entry verifies the application detail page.',
    'PUBLISHED'
FROM generate_series(1, 21) AS i
UNION ALL
SELECT * FROM (
    VALUES
        ('phase2-qa-draft', 'Catalog QA Draft', 'Internal fixture.', 'Draft fixture.', 'DRAFT'),
        ('phase2-qa-suspended', 'Catalog QA Suspended', 'Internal fixture.', 'Suspended fixture.', 'SUSPENDED')
) AS hidden_apps;
