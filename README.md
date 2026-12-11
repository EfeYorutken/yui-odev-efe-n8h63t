# mimari secimler

+ PostgreSQL
    + ilerliyen asamalarda concurrent sureclerde verinin korunması icin gerekli ozellikleri kendiliginden barindiriyor olmasi
+ NodeJS
    + gelisitiricinin kullanilan dil (typescript), gelistirme araclari (npm) ve aracin kendisine olan asinaligi

kullanilan araclarin yanisira yine gelistiricinin asinaligindan dolayi backend kutuphanesi olarak `express.js`, alternatif `ORM`'ler arasinda `PostgreSQL`'e adapatasyonu bakimindan uygunlugu sebebiyle drizzle secilmistir. 

# kurulum ve calistirma

uygulama normal kosullarda calistirildiginda, calistirilan bilgisayarda `PostgreSQL` 5432 numarali port uzerinde bir arka plan sunucusu olara calismalidir. calistirilmaya baslanmadan once,
`/backend/` klasörunde `npm init:db` komutu calistirilmalidir, bu uyguamanin ihtiyac duydugu tablolarin olusuturulmasini saglayacaktir. Tablolar olusturulduktan sonra, yine ayni klasorde `npm run run` komutunun calisitirilmasiyla backend uygulamasi calisacaktir ve kullanici sureci durdurana kadar calismaya devam edecektir. calisma esnasind `http://localhost:3141` adresine uygun istkeler atilarak manuel test yapilabilecegi gibi, bir tarayicidan `http://localhost:3141/swagger/` adresine gidilerek endpointler manuel test edilebilir.

# api dokumantasyonu

> butun endpointler post istegi kabul etmektedir

/create_user
    + parametreler : username : string, password : string
    + `users` tablosu icerisinde bir yeni bir kullanici olusturur, uygulamanin kullanilabilmesi icin bu endpoint'e istek atilmasi zorunludur

/create_account
    + parametreler : account_name : string (opsiyonel)
    + create_user ile olusturulan kullaniciya ait bir hesap olusturur

/get_account_details
/handle_money_io
/user_balance
/history_by_balance_change
/history_between_dates

# database dizayni
![[./database_schema.png]]
