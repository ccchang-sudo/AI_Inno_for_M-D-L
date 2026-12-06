# AI行銷與流通創新應用｜課程網站（週一班・週次版）

純靜態網站，可直接掛在 GitHub Pages。

## 一、部署
1. 建立 GitHub 倉庫（公開或私有皆可，私有需付費方案才能開 Pages）。
2. 把本資料夾「裡面所有檔案」（含隱藏檔 `.nojekyll`）上傳到倉庫**根目錄**。
3. Settings → Pages → Source：Deploy from a branch → `main` / `(root)` → Save。
4. 網址：`https://<帳號>.github.io/<倉庫名>/`

## 二、顯示／隱藏開關（只有倉庫擁有人看得到）
- 學生端：未開放的範本顯示「🔒 尚未開放」，沒有任何開關或登入入口。
- 擁有人：開啟 `https://<帳號>.github.io/<倉庫名>/owner.html`（沒有放在選單，也不會被搜尋引擎收錄），用 GitHub Token 登入一次。
  之後在任何頁面，每個範本旁都會出現「學生可見／已隱藏」開關，右下角有「👑 擁有人」總面板，可隨時切換、一鍵全部顯示或隱藏。
- 切換會透過 GitHub API 提交 `data/visibility.json`，學生端約 1–2 分鐘後生效（等 GitHub Pages 重新發布）。
- 預設：只有授課大綱顯示，其餘範本全部隱藏。

### 取得 Token（1 分鐘）
GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate new token  
- Repository access：Only select repositories → 只選此倉庫  
- Permissions → Repository permissions → **Contents：Read and write**  
- 產生後複製，貼到 owner.html。Token 只存在你瀏覽器的 localStorage，不會寫進網站；用完可按「登出」。

### 限制（請留意）
- 這是靜態網站，「隱藏」是隱藏下載入口；若有人知道檔案網址（`downloads/…`），仍可直接下載。需要嚴格保密請改用學校教學平台發放。
- 沒有 token 的人無法操作開關（寫入需要 GitHub 授權），即使知道 owner.html 也一樣。

## 三、自行修改
- 授課教師：用文字編輯器開啟 `syllabus.html`，搜尋「請自行填寫」。
- 更新範本：用同檔名覆蓋 `downloads/` 內的檔案。
- 外觀：`assets/style.css` 最上方的 `:root` 變數。
