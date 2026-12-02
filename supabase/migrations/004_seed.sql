-- KELAS DIGITAL — 004: data awal. Semua harga & teks bisa diubah admin lewat dashboard.

insert into categories (slug, name, description, icon, sort_order) values
  ('akademik', 'Jasa Akademik', 'Makalah, jurnal, proposal, PPT', 'GraduationCap', 1),
  ('kreatif',  'Jasa Kreatif',  'Video, desain poster, logo', 'Clapperboard', 2),
  ('digital',  'Jasa Digital',  'Script, copywriting, landing page', 'Code2', 3),
  ('lainnya',  'Jasa Lainnya',  'Layanan khusus sesuai kebutuhan', 'Sparkles', 4)
on conflict (slug) do nothing;

do $$
declare r record; pid uuid;
begin
  for r in select * from (values
    ('akademik','pembuatan-makalah','Pembuatan Makalah','Makalah terstruktur dengan referensi yang jelas sesuai topik dan format kampus Anda.','FileText',35000,3,true),
    ('akademik','pembuatan-ppt','Pembuatan PPT Presentasi','Slide presentasi rapi dan menarik untuk kuliah, seminar, atau bisnis.','Presentation',25000,2,true),
    ('akademik','editing-proofreading','Editing & Proofreading','Perbaikan tata bahasa, ejaan, dan gaya penulisan naskah.','PenLine',20000,2,false),
    ('kreatif','video-promosi','Video Promosi','Video promosi singkat untuk produk dan brand Anda.','Video',120000,5,true),
    ('kreatif','desain-logo','Desain Logo','Logo profesional dengan file siap pakai untuk cetak dan digital.','Palette',75000,4,true),
    ('kreatif','desain-feed-instagram','Desain Feed Instagram','Template feed konsisten sesuai identitas brand.','Instagram',50000,3,false),
    ('digital','script-youtube','Script Video YouTube','Naskah video dengan hook kuat dan alur yang enak ditonton.','ScrollText',40000,2,false),
    ('digital','landing-page','Pembuatan Landing Page','Landing page responsif untuk promosi produk atau acara.','LayoutTemplate',250000,7,true)
  ) as t(cat, slug, name, descr, icon, base, days, popular)
  loop
    insert into products (category_id, slug, name, description, icon, is_popular, terms)
    select c.id, r.slug, r.name, r.descr, r.icon, r.popular,
           'Hasil dikerjakan sesuai brief; revisi mengikuti paket; pembayaran dilakukan di muka.'
    from categories c where c.slug = r.cat
    on conflict (slug) do nothing
    returning id into pid;
    if pid is not null then
      insert into product_packages (product_id, name, description, price, eta_days, revisions, sort_order) values
        (pid, 'Basic',    'Cocok untuk kebutuhan sederhana',  r.base,                  r.days + 2, 1, 1),
        (pid, 'Standard', 'Revisi 2x, hasil lebih detail',    round(r.base * 1.8),     r.days,     2, 2),
        (pid, 'Premium',  'Revisi 5x, prioritas dukungan',    r.base * 3,              r.days + 1, 5, 3);
    end if;
  end loop;
end $$;

insert into vouchers (code, discount_type, discount_value, max_discount, min_order, usage_limit)
values ('DIGITAL10', 'percent', 10, 50000, 0, 100) on conflict (code) do nothing;

insert into website_settings (key, value) values
  ('site',    '{"name":"KELAS DIGITAL","whatsapp":"","email":"","instagram":""}'),
  ('hero',    '{"headline":"Pesan jasa digital semudah top-up.","subtitle":"Akademik, kreatif, dan digital dalam satu tempat."}'),
  ('payment', '{"method":"qris_self","expiry_minutes":30,"unique_code_max":999}')
on conflict (key) do nothing;

-- JADIKAN AKUN ANDA ADMIN: daftar dulu di website, lalu jalankan (ganti emailnya):
-- update profiles set role = 'admin' where email = 'emailanda@contoh.com';
