# Mimari Seçimler

- PostgreSQL
    - İlerleyen aşamalarda eşzamanlı süreçlerde verinin korunması için gerekli özellikleri kendiliğinden barındırıyor olması
- NodeJS
    - Geliştiricinin kullanılan dil (TypeScript), geliştirme araçları (npm) ve aracın kendisine olan aşinalığı

Kullanılan araçların yanı sıra yine geliştiricinin aşinalığından dolayı backend kütüphanesi olarak `express.js`, alternatif `ORM`'ler arasında `PostgreSQL`'e adaptasyonu bakımından uygunluğu sebebiyle `Drizzle` seçilmiştir.

# Kurulum ve Çalıştırma

Uygulama normal koşullarda çalıştırıldığında, çalıştırılan bilgisayarda `PostgreSQL` 5432 numaralı port üzerinde bir arka plan sunucusu olarak çalışmalıdır. Çalıştırılmaya başlanmadan önce `/backend/` klasöründe `npm init:db` komutu çalıştırılmalıdır; bu, uygulamanın ihtiyaç duyduğu tabloların oluşturulmasını sağlayacaktır. Tablolar oluşturulduktan sonra, yine aynı klasörde `npm run run` komutunun çalıştırılmasıyla backend uygulaması çalışacaktır ve kullanıcı süreci durdurana kadar çalışmaya devam edecektir. Çalışma esnasında `http://localhost:3141` adresine uygun istekler atılarak manuel test yapılabileceği gibi, bir tarayıcıdan `http://localhost:3141/swagger/` adresine gidilerek endpoint'ler manuel test edilebilir.

Unit testler için `/backend` klasöründe `npm run test:unit` komutu çalistirilmalidir

Uygulama Docker üzerinden `/backend/` klasöründe aşağıdaki komut çalıştırıldıktan sonra tarayıcıdan `http://localhost:3141` adresine giderek kullanilabilir.

```bash
/backend/$ docker compose up -d --build
```

> Not : uygulama docker üzerinden çalıştırıldığında 5432 ve 3141 numaralı portlarda bir işlem yapılmıyor olması gerekmektedir

# API Dokümantasyonu

> Bütün endpoint'ler POST isteği kabul etmektedir

- `/create_user`
    - parametreler : username : string, password : string
    - `users` tablosu içerisinde yeni bir kullanıcı oluşturur; uygulamanın kullanılabilmesi için bu endpoint'e istek atılması zorunludur

> Geriye kalan bütün endpoint'ler, uygulamanın çalışması sırasında `create_user` endpoint'ine istek atılmadıysa hata verecektir

- `/create_account`
    - parametreler : account_name : string (opsiyonel)
    - `create_user` ile oluşturulan kullanıcıya ait bir hesap oluşturur
    - Eğer bir `account_name` parametresi verilmiş ise, account kaydının isim kısmını bu değer olarak ayarlar

- `/get_account_details`
    - parametreler : account_id : number
    - Kullanıcıya ait `account_id` ID'sine sahip bir hesap olup olmadığını kontrol eder; eğer var ise bu hesabın detaylarını gösterir

- `/handle_money_io`
    - parametreler : amount : number, self_account : number, other_account : number (opsiyonel), io_type : union
    - Seçilen hesaba para yatırma, hesaptan para çekme ve başka bir hesaba para gönderme işlemleri bu endpoint üzerinden yapılır
    - Her işlem için `WAITING` statüsünde bir kayıt oluşturur; bu kayıtlar 500 milisaniyede bir toplanır ve işlenir
        - Söz konusu işlem, yeterli bakiye kontrolüne tabi olan işlemler için para çıkışı gerçekleşecek hesapta o an yeterli bakiye olup olmadığını kontrol eder
            - Eğer yok ise, kaydın statüsü `FAILED` olarak güncellenir, kayıtlarda başka bir değişiklik yapılmaz
            - Eğer var ise, kaydın statüsü `SUCCESSFULL` olarak güncellenir; işlem sonucunda para girişi olacak hesabın bakiyesi `amount` miktarında artırılır, para çıkışı olacak hesaptan `amount` miktarında bakiye azaltılır
    - `io_type` 'withdraw' (para çekme), 'deposit' (para yatırma) ve 'sending' (para gönderme) değerlerini alabilir; endpoint hangi finansal eylemlerin yapılması gerektiğine öncelikle bu parametreye bakarak karar verir
        - withdraw
            - `amount` miktarda para çekme işlemi için `withdraw` tablosunda `WAITING` durumunda bir kayıt oluşturur
            - Verildiyse bile `other_account` parametresini göz ardı eder
            - Yeterli bakiyenin kontrolüne tabidir
        - deposit
            - `amount` miktarda para yatırma işlemi için `deposit` tablosunda `WAITING` durumunda bir kayıt oluşturur
            - Verildiyse bile `other_account` parametresini göz ardı eder
        - sending
            - `amount` miktarda parayı `self_account` hesabından çıkartıp `other_account` hesabına ekler
            - `amount` miktarda para gönderme işlemi için `sendings` tablosunda `WAITING` durumunda bir kayıt oluşturur

- `/user_balance`
    - Kullanıcıya ait bütün hesaplarda toplam ne kadar bakiye olduğunu gösterir

- `/history_by_balance_change`
    - parametreler : delta_balance : number
    - Kullanıcı adına oluşturulmuş bütün işlemler arasında, kullanılan para miktarı `delta_balance` olan bütün kayıtları döndürür

- `/history_between_dates`
    - parametreler : begin : string, end : string
    - Kullanıcı tarafından, `YYYY-MM-DD` formatında verilen başlangıç ve bitiş tarihleri arasında oluşturulan bütün işlem kayıtlarını döndürür

> `/backend/src/openapi.yaml` dosyasında belirtilen parametre tipleri, Swagger'ın API'yi anlamlandırabilmesi içindir

# Veritabanı Dizaynı
![database schema](./database_schema.png)

# Testler
## Unit testler
Unit testler tamamen bir LLM tarafından oluşturulmuştur. Test caseler `backend/tests/unit/test_cases.md` dosyasında, ingilizce bir şekilde anlatılmaktadır ve Agent'a `backend/tests/unit/test_case_formation_for_llms.md` dosyasını okuyup içerdiği komutları yerine getirmesi söylenerek oluşturulmuştur.

### Agent ve Prompt

+ Agent : Opencode, versiyon 1.18.35
+ LLM : BigPickle, Opencode

+ Agent'a verilen prompt
```text
read and execute on the instructions listed in the file `backend/tests/unit/test_case_formation_for_llms.md`
```

## Integration testler
Unit testler tamamen bir LLM tarafından oluşturulmuştur. Test caseler `backend/tests/unit/integration_tests.md` dosyasında, ingilizce bir şekilde anlatılmaktadır ve Agent'a `backend/tests/integration/test_formation_for_llms.md` dosyasını okuyup içerdiği komutları yerine getirmesi söylenerek oluşturulmuştur.

### Agent ve Prompt

+ Agent : Opencode, versiyon 1.18.35
+ LLM : BigPickle, Opencode

+ Agent'a verilen prompt
```text
read and execute on the instructions listed in the file `backend/tests/integration/test_formation_for_llms.md`
```

# İleride İmplemente Edilecekler

> Başvuru sürecinde belirlediğim tarihe kadar uygulamanın tamamlanan bölümü bu
> branch'tedir. Uygulamanını tam, temiz, optimize ve genel olarak daha kabul 
> edilebilir versiyonunu `better_version` branch'inde bulabilirsiniz.

- Concurrency control
- Entegrasyon testleri
- Eksik özellik implementasyonları
- Stres testleri
