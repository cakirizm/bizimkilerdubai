// Supabase projenin adresi ve "anon" (herkese açık) anahtarı. Boş kalırsa uygulama deneme modunda çalışır.
// Buraya asla service_role anahtarı yazma.
// googleCards: kartlarda Google puanı. Her gösterim Google'da ücretli istek sayılabilir, kapatmak için false yap.
// login: 'sifre' e-posta ve şifre ile üyelik. 'kod' yaparsan e-postaya kod gider; önce Supabase'de SMTP bağla ve şablonlara {{ .Token }} ekle.
window.BIZ_CONFIG = { url: 'https://rfhtespevcatkcsauaop.supabase.co', anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJmaHRlc3BldmNhdGtjc2F1YW9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg3ODk3MTYsImV4cCI6MjExNDM2NTcxNn0.Kxg3FKq26P7AUddbXtmVqQ6KfOl4QC9cPho4eSAtgsM', googleCards: false, login: 'sifre' };
