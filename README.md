# Dog Breeds (A–D) — React Native (Expo SDK 58)

BSM447 dersi (Güz 2026–2027) kapsamında geliştirilen React Native mobil uygulaması. [Dog CEO API](https://dog.ceo/dog-api/) üzerinden **A–D** harfleriyle başlayan köpek ırklarını listeler, alt ırk sayılarını gösterir, detay ekranında rastgele 3 görsel sunar ve favori ırklar ile son aramaları `AsyncStorage` üzerinde saklar.

## Özellikler

- **A–D Irk Listesi (`Liste`):** `/breeds/list/all` uç noktasından alınan verileri `A–D` aralığında filtreler, alfabetik sıralar ve her ırk için alt ırk sayısı ile isimlerini gösterir.
- **Arama ve Geçmiş Yönetimi:** Yazarken listeyi anlık filtreler; arama butonu veya `Enter` ile arama son aramalara kaydedilir. Aynı sorguyla ikinci `Enter` basışında listelenen ilk kaydın detay ekranına geçer. Son aramalar `AsyncStorage` içinde tutulur ve tek tuşla temizlenebilir.
- **Irk Detayı (`Detay`):** Seçilen ırk için `/breed/{breed}/images/random/3` üzerinden 3 rastgele görsel getirir, alt ırkları listeler ve ırkı kaydedilenlere ekleme/çıkarma imkânı sunar.
- **Kaydedilenler (`Kaydedilenler`):** Favoriye alınan ırkları kalıcı olarak listeler ve doğrudan detay ekranına yönlendirir.
- **Navigasyon:** Alt sekme navigasyonu (`Liste`, `Kaydedilenler`) ve yığın navigasyonu (`Detay`).

## Kullanılan Teknolojiler

- **Expo (SDK 58)** & **React Native**
- **TypeScript**
- **React Navigation** (Bottom Tabs & Native Stack)
- **AsyncStorage** (`@react-native-async-storage/async-storage`)
- **Dog CEO API**

## Kurulum ve Çalıştırma

```bash
npm install
npx expo start