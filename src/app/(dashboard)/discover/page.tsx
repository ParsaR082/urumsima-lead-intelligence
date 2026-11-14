"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Compass, Sparkles, AlertCircle, Loader2, ArrowLeft } from "lucide-react";

const TARGET_COUNTRIES = [
  { code: "DE", name: "آلمان (Germany)", defaultCities: ["Berlin", "München", "Hamburg", "Frankfurt", "Köln", "Düsseldorf", "Stuttgart"] },
  { code: "AE", name: "امارات متحده عربی (UAE)", defaultCities: ["Dubai", "Abu Dhabi", "Sharjah", "Ajman"] },
  { code: "IR", name: "ایران (Iran)", defaultCities: ["Tehran", "Isfahan", "Mashhad", "Shiraz", "Tabriz", "Karaj", "Urmia"] },
  { code: "TR", name: "ترکیه (Turkey)", defaultCities: ["Istanbul", "Ankara", "Izmir", "Antalya"] },
  { code: "GB", name: "انگلستان (United Kingdom)", defaultCities: ["London", "Manchester", "Birmingham"] },
  { code: "FR", name: "فرانسه (France)", defaultCities: ["Paris", "Lyon", "Marseille"] },
  { code: "CA", name: "کانادا (Canada)", defaultCities: ["Toronto", "Vancouver", "Montreal"] },
];

const INDUSTRIES = [
  { key: "all_industries", name: "🌐 تمامی اصناف و کسب‌وکارها (جستجوی جامع در همه حوزه‌ها)" },
  { key: "clothing_shoes", name: "فروشگاه‌های کیف، کفش و پوشاک (Shoe & Clothing Stores)" },
  { key: "electronics_mobile", name: "فروشگاه‌های موبایل و لوازم الکترونیک (Mobile & Electronics)" },
  { key: "furniture_interior", name: "مبلمان و دکوراسیون داخلی (Furniture & Decor)" },
  { key: "industrial_mfg", name: "تولیدکنندگان صنعتی (Industrial Manufacturers)" },
  { key: "factories_workshops", name: "کارخانه‌ها و کارگاه‌های تولیدی (Factories & Workshops)" },
  { key: "construction_materials", name: "ساختمان و مصالح ساختمانی (Construction Materials)" },
  { key: "automotive", name: "خودرو، تعمیرگاه و وسایل نقلیه (Automotive Dealers & Repair)" },
  { key: "import_export", name: "بازرگانی، واردات و صادرات (Importers & Exporters)" },
  { key: "wholesale_distribution", name: "عمده‌فروشی و پخش (Wholesalers & Distributors)" },
  { key: "hospitality_tourism", name: "هتل‌ها، کافه‌ها و رستوران‌ها (Hotels & Hospitality)" },
  { key: "beauty_wellness", name: "زیبایی، سالن‌ها و کلینیک‌های سلامت (Beauty & Wellness)" },
  { key: "other_custom", name: "سایر کسب‌وکارها (Other Custom)" },
];

const PROVIDERS = [
  {
    key: "overpass",
    name: "استخراج زنده از نقشه‌های جهانی و وب (OpenStreetMap & Nominatim Live)",
    desc: "جستجوی ۱۰۰٪ زنده و استخراج اطلاعات دقیق: نام کسب‌وکار، وب‌سایت، شماره تلفن، اینستاگرام، فیسبوک، واتساپ و آدرس واقعی",
    isRecommended: true,
  },
  {
    key: "google_places",
    name: "گوگل مپس و پِلیسز (Google Places API)",
    desc: "نیاز به کلید فعال گوگل کلود دارد (در صورت عدم وجود از شبکه جهانی OSM استفاده می‌شود)",
    disabled: true,
  },
];

export default function DiscoverPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(TARGET_COUNTRIES[0]);
  const [city, setCity] = useState("Berlin");
  const [industryKey, setIndustryKey] = useState("all_industries");
  const [keywords, setKeywords] = useState("");
  const [selectedProviders, setSelectedProviders] = useState<string[]>(["overpass"]);
  const [maxResults, setMaxResults] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleCountryChange(code: string) {
    const found = TARGET_COUNTRIES.find((c) => c.code === code) || TARGET_COUNTRIES[0];
    setSelectedCountry(found);
    setCity(found.defaultCities[0] || "");
  }

  function toggleProvider(key: string) {
    if (selectedProviders.includes(key)) {
      if (selectedProviders.length > 1) {
        setSelectedProviders(selectedProviders.filter((k) => k !== key));
      }
    } else {
      setSelectedProviders([...selectedProviders, key]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const campaignName = name.trim() || `کشف ${city} - ${selectedCountry.name}`;

    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: campaignName,
          countryCode: selectedCountry.code,
          countryName: selectedCountry.name,
          city,
          industryKey,
          keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean),
          languages: ["fa", "en", "de"],
          providerKeys: selectedProviders,
          maxResults: Number(maxResults),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در ایجاد کمپین");

      router.push("/campaigns");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
            <Compass className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">ایجاد کمپین کشف سرنخ تجاری</h1>
            <p className="text-sm text-slate-500">
              مشخصات منطقه و صنعت مورد نظر را تعیین کنید تا کاوشگر پس‌زمینه شروع به جمع‌آوری و ارزیابی کند.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        {/* Campaign Name */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            نام کمپین (اختیاری)
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: فروشگاه‌های کفش برلین - فاز ۱"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        {/* Location Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">کشور مقصد</label>
            <select
              value={selectedCountry.code}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {TARGET_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">شهر یا منطقه</label>
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="مثال: Berlin یا Dubai"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm ltr"
            />
          </div>
        </div>

        {/* Industry and Keywords */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">صنعت و رسته تجاری</label>
            <select
              value={industryKey}
              onChange={(e) => setIndustryKey(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind.key} value={ind.key}>
                  {ind.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">کلمات کلیدی جستجو (اختیاری - با ویرگول)</label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="اختیاری - مثال: boutique, cafe, dental"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm ltr"
            />
          </div>
        </div>

        {/* Providers Selection */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-2">ارائه‌دهندگان داده</label>
          <div className="grid grid-cols-1 gap-3">
            {PROVIDERS.map((prov) => {
              const isSelected = selectedProviders.includes(prov.key);
              return (
                <div
                  key={prov.key}
                  onClick={() => !prov.disabled && toggleProvider(prov.key)}
                  className={`p-4 rounded-xl border flex items-start justify-between cursor-pointer transition-all ${
                    prov.disabled
                      ? "opacity-50 cursor-not-allowed bg-slate-50 border-slate-200"
                      : isSelected
                      ? "bg-blue-50/50 border-blue-500 ring-1 ring-blue-500"
                      : "bg-white border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">{prov.name}</span>
                      {prov.isRecommended && (
                        <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                          فعال / بومی
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{prov.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    disabled={prov.disabled}
                    onChange={() => {}}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300 mt-1"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Max Results */}
        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">
            حداکثر تعداد سرنخ در این کمپین: {maxResults} مورد
          </label>
          <input
            type="range"
            min="10"
            max="100"
            step="10"
            value={maxResults}
            onChange={(e) => setMaxResults(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        {/* Submit Button */}
        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                در حال ثبت کمپین...
              </>
            ) : (
              <>
                <span>آغاز کاوش و استخراج</span>
                <ArrowLeft className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

