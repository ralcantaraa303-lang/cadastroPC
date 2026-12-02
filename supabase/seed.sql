-- =============================================================================
-- RigForge — Seed SQL (Componentes de Referencia nas 8 Categorias)
-- =============================================================================
-- Execute este script no SQL Editor do Supabase APOS executar supabase/schema.sql.
-- Ele popula a tabela public.hardware_components com peças reais de referencia
-- (idempotente com ON CONFLICT DO NOTHING; nao cria usuarios nem builds falsas).
-- =============================================================================

insert into public.hardware_components
  (id, category, name, brand, series_badge, price_usd, tdp_watts, summary_spec, specs, release_year)
values
  (
    'cpu:seed:ryzen-7-9800x3d',
    'cpu',
    'AMD Ryzen 7 9800X3D',
    'AMD',
    'ZEN 5 X3D',
    479.00,
    120,
    'AM5 • 8C/16T • 5.2 GHz • 120W',
    '{"socket":"AM5","architecture":"Zen 5","lithographyNm":4,"cores":8,"threads":16,"baseClockGhz":4.7,"boostClockGhz":5.2,"l3CacheMb":96,"supportedMemory":["DDR5"],"pcieVersion":"PCIe 5.0"}'::jsonb,
    2024
  ),
  (
    'cpu:seed:core-ultra-7-265k',
    'cpu',
    'Intel Core Ultra 7 265K',
    'Intel',
    'ARROW LAKE',
    394.00,
    125,
    'LGA1851 • 20C • 5.5 GHz • 125W',
    '{"socket":"LGA1851","architecture":"Arrow Lake","lithographyNm":3,"cores":20,"threads":20,"baseClockGhz":3.9,"boostClockGhz":5.5,"l3CacheMb":30,"supportedMemory":["DDR5"],"pcieVersion":"PCIe 5.0"}'::jsonb,
    2024
  ),
  (
    'motherboard:seed:msi-b650-tomahawk',
    'motherboard',
    'MSI MAG B650 TOMAHAWK WIFI',
    'MSI',
    'AM5 B650',
    189.99,
    40,
    'AM5 • ATX • DDR5 • 4x DIMM',
    '{"socket":"AM5","chipset":"B650","formFactor":"ATX","memoryType":"DDR5","memorySlots":4,"maxMemoryGb":256,"m2Slots":3,"sataPorts":6,"pcieVersion":"PCIe 4.0"}'::jsonb,
    2023
  ),
  (
    'motherboard:seed:asus-z890-prime',
    'motherboard',
    'ASUS PRIME Z890-P WIFI',
    'ASUS',
    'LGA1851 Z890',
    249.99,
    45,
    'LGA1851 • ATX • DDR5 • 4x DIMM',
    '{"socket":"LGA1851","chipset":"Z890","formFactor":"ATX","memoryType":"DDR5","memorySlots":4,"maxMemoryGb":256,"m2Slots":4,"sataPorts":4,"pcieVersion":"PCIe 5.0"}'::jsonb,
    2024
  ),
  (
    'gpu:seed:rtx-5070-ti',
    'gpu',
    'GeForce RTX 5070 Ti — MSI SHADOW 3X OC',
    'MSI',
    'BLACKWELL',
    829.99,
    300,
    '16GB GDDR7 • 303mm • 300W',
    '{"architecture":"Blackwell","lithographyNm":4,"vramGb":16,"vramType":"GDDR7","memoryBusBits":256,"baseClockMhz":2300,"boostClockMhz":2497,"lengthMm":303,"pcieInterface":"PCIe 5.0 x16"}'::jsonb,
    2025
  ),
  (
    'gpu:seed:rx-9070-xt',
    'gpu',
    'Radeon RX 9070 XT — Sapphire PULSE',
    'Sapphire',
    'RDNA 4',
    599.99,
    304,
    '16GB GDDR6 • 320mm • 304W',
    '{"architecture":"RDNA 4","lithographyNm":4,"vramGb":16,"vramType":"GDDR6","memoryBusBits":256,"baseClockMhz":2400,"boostClockMhz":2970,"lengthMm":320,"pcieInterface":"PCIe 5.0 x16"}'::jsonb,
    2025
  ),
  (
    'ram:seed:gskill-flare-x5-32gb',
    'ram',
    'G.Skill Flare X5 32 GB',
    'G.Skill',
    'DDR5-6000',
    89.99,
    12,
    'DDR5-6000 • CL30 • 2x16GB',
    '{"memoryType":"DDR5","totalCapacityGb":32,"moduleCount":2,"capacityPerModuleGb":16,"speedMts":6000,"casLatency":30,"voltageV":1.35}'::jsonb,
    2024
  ),
  (
    'storage:seed:samsung-990-pro-2tb',
    'storage',
    'Samsung 990 Pro 2TB',
    'Samsung',
    'M.2 NVME',
    149.99,
    8,
    '2TB M.2 NVMe • PCIe 4.0 x4',
    '{"interfaceType":"M.2 NVMe","formFactor":"M.2-2280","capacityGb":2000,"readSpeedMbS":7450,"writeSpeedMbS":6900,"pcieGeneration":"M.2 PCIe 4.0 X4"}'::jsonb,
    2024
  ),
  (
    'psu:seed:msi-a850gl-pcie5',
    'psu',
    'MSI MAG A850GL PCIE5',
    'MSI',
    '80+ GOLD',
    121.99,
    0,
    '850W • 80+ Gold • Full Modular',
    '{"wattage":850,"efficiencyRating":"80+ Gold","modular":"Full","atxStandard":"ATX 3.0","lengthMm":140,"pcie5Connector":true}'::jsonb,
    2024
  ),
  (
    'cpuCooler:seed:arctic-lf3-360',
    'cpuCooler',
    'ARCTIC Liquid Freezer III 360',
    'ARCTIC',
    '360MM AIO',
    90.08,
    18,
    '360mm AIO • 340W Max',
    '{"coolerType":"AIO","radiatorSizeMm":360,"heightMm":64,"maxTdpRatingWatts":340,"noiseLevelDba":24.5,"supportedSockets":["AM5","AM4","LGA1851","LGA1700"]}'::jsonb,
    2024
  ),
  (
    'case:seed:corsair-4000d',
    'case',
    'Corsair 4000D Airflow',
    'Corsair',
    'ATX MID TOWER',
    104.99,
    0,
    'ATX Mid Tower • Max GPU 360mm',
    '{"supportedFormFactors":["ATX","mATX","Mini-ITX"],"maxGpuLengthMm":360,"maxCoolerHeightMm":170,"maxRadiatorSizeMm":360,"maxPsuLengthMm":180}'::jsonb,
    2023
  )
on conflict (id) do nothing;

