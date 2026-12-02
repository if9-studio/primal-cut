import type { Language } from './language'

export const DEFAULT_LD_DESCRIPTIONS: Readonly<Record<Language, string>> = {
  'en': 'Free client-side PNG to macOS .icns and multi-size PNG icon generator. Applies Apple 22.37% rounded corners, 120px safe padding, and bicubic resampling locally in your browser with zero uploads.',
  'de': 'Kostenloser clientseitiger Konverter von PNG zu macOS-.icns und mehrskaligen PNG-Sets. Wendet 22,37 % macOS-Rundung, 120-px-Schutzabstand und bikubische Skalierung lokal ohne Upload an.',
  'es': 'Conversor gratuito en el navegador de PNG a .icns de macOS y paquetes PNG multiresolución. Aplica esquinas redondeadas al 22,37 %, margen seguro de 120 px y reescalado bicúbico en local sin subir archivos.',
  'fr': 'Générateur gratuit côté client de PNG vers .icns macOS et jeux d’icônes PNG multi-tailles. Applique localement l’arrondi macOS de 22,37 %, la marge de sécurité de 120 px et le rééchantillonnage bicubique sans envoi serveur.',
  'pt-BR': 'Gerador gratuito de ícones .icns para macOS e conjuntos PNG em vários tamanhos, direto no navegador. Aplica cantos arredondados de 22,37%, margem segura de 120 px e reamostragem bicúbica localmente, sem enviar arquivos.',
  'ru': 'Бесплатный генератор значков .icns для macOS и наборов PNG разных размеров в браузере. Применяет скругление 22,37%, безопасные поля 120 px и бикубическое масштабирование локально, без загрузки файлов на сервер.',
  'ja': 'ブラウザ上で完結する無料の PNG → macOS .icns・複数サイズ PNG アイコン生成ツール。22.37% の角丸、120px 安全余白、バイキュービック補間をローカル処理し、画像をサーバーへ送信しません。',
  'ko': '브라우저에서 로컬로 실행되는 무료 PNG → macOS .icns 및 다중 크기 PNG 아이콘 생성기. 22.37% 둥근 모서리, 120px 안전 여백, 바이큐빅 리샘플링을 업로드 없이 처리합니다.',
  'zh-CN': '纯浏览器本地运行的 PNG 转 macOS .icns 与多尺寸 PNG 图标生成工具，自动应用 22.37% macOS 圆角、120px 安全边距与双三次插值，图像零上传。',
  'zh-TW': '純瀏覽器本機運行的 PNG 轉 macOS .icns 與多尺寸 PNG 圖示生成工具，自動套用 22.37% macOS 圓角、120px 安全邊距與雙三次插值，圖片零上傳。',
}

