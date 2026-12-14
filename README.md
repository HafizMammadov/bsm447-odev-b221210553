# Köpek Irkları (A–D) — BSM447 Mobil Uygulama Geliştirme Dönem Ödevi

- **Öğrenci No:** <B221210553>
- **Konu ve Varyant:** K33 Köpek Irkları — Varyant a (A–D ile başlayan ırklar)
- **Ek Kural:** 8. Son 5 arama (Arama kutusunun altında son 5 arama çip olarak görünür; dokunulduğunda o arama yapılır)
- **Kalıcı Veri Yöntemi:** `AsyncStorage` (`@react-native-async-storage/async-storage`)

## Proje Tanıtımı

Bu proje, BSM447 Mobil Uygulama Geliştirme dersi kapsamında React Native ve Expo (TypeScript) kullanılarak geliştirilmiş tek bir mobil uygulamadır. Veri, uygulama çalışırken doğrudan [Dog CEO API](https://dog.ceo/dog-api/) (`https://dog.ceo/api/breeds/list/all` ve `https://dog.ceo/api/breed/{ırk}/images/random/3`) üzerinden çekilir[cite: 22, 37].

### Ekranlar ve Yapı

- **Liste (`Bottom Tab Navigator`):** API'den gelen nesne `Object.keys` ile diziye çevrilir, **A–D** ile başlayan ırklar süzülür ve `FlatList` (`keyExtractor`) üzerinde ırk adı ve alt ırk sayısıyla gösterilir. Üstteki arama kutusu büyük/küçük harfe duyarsız arama yapar; altında **Son 5 arama** çipleri yer alır ve dokunulduğunda ilgili aramayı çalıştırır[cite: 22, 23, 37].
- **Detay (`Native Stack Navigator`):** Alt sekmelerin üzerinde açılır; seçilen kaydı `route.params` ile alır, ilgili ırk için 3 rastgele görseli ve alt ırkları listeler, **Kaydet / Kaydedilenlerden çıkar** aksiyonunu sunar[cite: 22, 37].
- **Kaydedilenler (`Bottom Tab Navigator`):** Kaydedilen kayıtları `AsyncStorage` üzerinde saklar ve uygulama kapatılıp açıldığında yerinde durmalarını sağlar[cite: 22].

## Bağlantılar

- **Android APK Bağlantısı:** [Android APK İndir](https://expo.dev/accounts/bsm447-k33-kopek-irkleri/projects/bsm447-k33-kopek-irkleri/builds/7f1d148f-68a8-4d63-9ebe-dc61c489d5c0)
- **Ekran Kaydı Bağlantısı (Maks. 1 Dakika — Liste, Detay, Kaydedilenler):** [Ekran Kaydını İzle](https://drive.google.com/file/d/1aGX51dngWYjr7qxPb9w9m8gL0WxZuWNi/view?usp=sharing)

## Ekran Görüntüleri

| Liste Ekranı | Detay Ekranı | Kaydedilenler Ekranı |
| :---: | :---: | :---: |
| ![Liste Ekranı](screenshots/ListeScreen.png) | ![Detay Ekranı](screenshots/DetayScreen.png) | ![Kaydedilenler Ekranı](screenshots/Alert_KaydedilenlerScreen.png) |

### Diğer Ekran Görüntüleri

| Kayıt Bildirimi | Toplu Silme Bildirimi | Boş Kaydedilenler |
| :---: | :---: | :---: |
| ![Kayıt Bildirimi](screenshots/Bildirimli_DetayScreen.png) | ![Toplu Silme Bildirimi](screenshots/TumunuSil_Bildirimi.png) | ![Boş Kaydedilenler](screenshots/Empty_KaydedilenlerScreen.png) |

## Kurulum ve Çalıştırma

```bash
npm install
npx expo-doctor 
npx expo start