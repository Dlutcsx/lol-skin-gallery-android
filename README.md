# 皮肤图鉴 · Android

在手机本地导入 Excel，按分类浏览《英雄联盟》皮肤。支持搜索、英雄与品质筛选、获取时间或发布日期排序，以及按英雄或品质分组。

## 安装和更新

1. 从 [GitHub Releases](https://github.com/Dlutcsx/lol-skin-gallery-android/releases/latest) 下载 APK，使用 Android 系统安装器安装。
2. 打开「皮肤图鉴」，点「选择 Excel」。支持 .xlsx、.xls、.xlsm、.xlsb 和 .csv。
3. 右上角「更新」会在浏览器里打开最新发布页。下载后覆盖安装即可。

适用于 Android 8.0 或更高版本及近期的 Android System WebView。应用默认打开第一张工作表，可用文件名下方的「工作表」下拉框切换。每张表的首行为分类名称。Excel 由应用内网页在手机本地解析。皮肤资料随 APK 提供，加载原画和徽标需要联网。

作者：[B站：**终不似**](https://space.bilibili.com/2008664369)

## 构建 APK

准备 PowerShell 7、JDK 17 或更高版本、Android SDK Platform 35 和 SDK Build Tools 35。使用固定的应用签名密钥构建正式发布版本。

```powershell
& {
    $ErrorActionPreference = 'Stop'
    $sdk = 'C:/Android/Sdk'
    $jdk = 'C:/Java/jdk-17'
    $keystore = 'C:/Android/Signing/skin-gallery.p12'
    $password = Read-Host '签名库密码' -MaskInput
    $env:SKIN_GALLERY_SIGNING_PASSWORD = $password
    try {
        ./build.ps1 -JavaHome $jdk -AndroidJar (Join-Path $sdk 'platforms/android-35/android.jar') -BuildTools (Join-Path $sdk 'build-tools/35.0.0') -KeyStore $keystore
    } finally {
        $env:SKIN_GALLERY_SIGNING_PASSWORD = $null
    }
}
```

APK 输出到 `dist/`。发布新版时增加 `versionCode`，更新 `versionName`，再使用同一密钥签名。

## 数据和依赖

- 国服皮肤目录来自腾讯国服资料，徽标资源来自 CommunityDragon。国际服发布日期来自 Meraki Analytics 和 lolskin.info。
- 随应用分发的 SheetJS CE 许可证见 `assets/vendor/LICENSE`。
- 本图鉴为玩家项目，游戏及皮肤原画相关权利归各自权利人。
