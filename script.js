/* =========================================
   【功能一：全域變數】
   搜尋：【全域變數】
   用途：保存目前掃描資料與掃描器狀態
========================================= */

// 保存目前掃描到的發票資料
let currentScanData = {
    invNum: "",
    price: null
};

// 保存 QR Code 掃描器物件
let html5QrcodeScanner = null;

// 防止相機被重複啟動
let isStartingScanner = false;
// 保存已經儲存過的發票號碼
const savedInvoiceNumbers = new Set();
// 防止同一張 QR Code 被重複處理
let isScanSuccessHandled = false;


/* =========================================
   【功能二：網頁初始化】
   搜尋：【網頁初始化】
   用途：綁定相機按鈕與分類按鈕
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // 取得開啟相機的按鈕
    const openCamBtn =
        document.getElementById("open-cam-btn");

    // 取得所有分類按鈕
    const categoryButtons =
        document.querySelectorAll(
            ".category-group .btn-cate"
        );

    // 綁定相機按鈕
    if (openCamBtn) {
        openCamBtn.addEventListener(
            "click",
            startScanner
        );
    } else {
        console.error(
            "【網頁初始化】找不到 open-cam-btn"
        );
    }

    // 綁定分類按鈕
    categoryButtons.forEach(button => {
        button.addEventListener("click", () => {

            // 讀取 HTML 中的分類名稱
            const categoryName =
                button.getAttribute("data-category");

            if (categoryName) {
                saveCategory(categoryName);
            } else {
                console.error(
                    "【網頁初始化】分類按鈕缺少 data-category"
                );
            }
        });
    });

    console.log("【網頁初始化】完成");
});


/* =========================================
   【功能三：啟動相機】
   搜尋：【啟動相機】
   用途：取得相機並開始掃描 QR Code
========================================= */

async function startScanner() {

    // 取得掃描畫面容器
    const reader = document.getElementById("reader");

    // 檢查掃描區域是否存在
    if (!reader) {
        console.error(
            "【啟動相機】找不到 id='reader'"
        );
        return;
    }

    // 檢查 QR Code 套件是否載入
    if (typeof Html5Qrcode === "undefined") {
        console.error(
            "【啟動相機】Html5Qrcode 套件尚未載入"
        );
        alert("掃描套件尚未載入，請檢查 HTML。");
        return;
    }

    // 避免相機重複啟動
    if (isStartingScanner) {
        console.warn("【啟動相機】正在啟動");
        return;
    }

    // 如果已經在掃描，就不再啟動一次
    if (
        html5QrcodeScanner &&
        html5QrcodeScanner.isScanning
    ) {
        console.warn("【啟動相機】相機已經在掃描");
        return;
    }

    isStartingScanner = true;
    isScanSuccessHandled = false;

      try {

        // 建立掃描器物件，只建立一次
        if (!html5QrcodeScanner) {
    html5QrcodeScanner = new Html5Qrcode("reader", {
        formatsToSupport: [
            Html5QrcodeSupportedFormats.QR_CODE
        ],
        experimentalFeatures: {
            useBarCodeDetectorIfSupported: false
        },
        verbose: true
    });
}
alert(
    "原生辨識引擎支援：" +
    ("BarcodeDetector" in window)
);
        // 取得瀏覽器可使用的相機清單
        const cameras = await Html5Qrcode.getCameras();

console.log("【啟動相機】可用相機：", cameras);
console.log(
    "【啟動相機】相機資料明細：",
    JSON.stringify(cameras, null, 2)
);

if (!Array.isArray(cameras) || cameras.length === 0) {
    throw new Error("找不到可用相機");
}

        if (!Array.isArray(cameras) || cameras.length === 0) {
            throw new Error("找不到可用相機");
        }

        // 優先選擇後置相機
        const selectedCamera =
            cameras.find(camera =>
                /back|rear|environment|後置|背面/i.test(
                    camera.label || ""
                )
            ) || cameras[0];

        // 取出相機 ID
        const cameraId =
            selectedCamera && selectedCamera.id;

        console.log("【啟動相機】選用相機：", selectedCamera);
        console.log("【啟動相機】相機 ID：", cameraId);

        // 確認相機 ID 有效
        if (
            typeof cameraId !== "string" ||
            cameraId.trim() === ""
        ) {
            throw new Error("相機 ID 無效");
        }

        // 設定掃描參數
       const config = {
    fps: 10,

    videoConstraints: {
        deviceId: { exact: cameraId },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
    }
};
              // 啟動相機
        await html5QrcodeScanner.start(
            cameraId,
            config,
            onScanSuccess,
            (errorMessage) => {}
        );

        console.log("【啟動相機】相機啟動成功");

        // =========================================
        // 【相機解析度與自動對焦】
        // =========================================

        const video = reader.querySelector("video");

        if (video && video.srcObject) {

            const track =
                video.srcObject.getVideoTracks()[0];

            if (track) {

                // 取得相機目前設定
                const settings = track.getSettings();

                // 取得相機支援功能
                const capabilities =
                    track.getCapabilities?.() || {};

                // 檢查實際解析度
                console.log(
                    "【相機解析度】",
                    settings.width,
                    "x",
                    settings.height
                );

                // 顯示相機完整設定
                console.log(
                    "【相機完整設定】",
                    settings
                );

                // 檢查支援的對焦模式
                console.log(
                    "【支援對焦模式】",
                    capabilities.focusMode
                );

                // 啟用持續自動對焦
                if (
                    capabilities.focusMode?.includes("continuous")
                ) {
                    try {
                        await track.applyConstraints({
                            advanced: [
                                { focusMode: "continuous" }
                            ]
                        });

                    } catch (error) {
                        console.warn(
                            "【自動對焦】設定失敗",
                            error
                        );
                    }

                } else {
                    console.warn(
                        "【自動對焦】無法透過瀏覽器設定"
                    );
                }

                // 確認目前實際對焦模式
                console.log(
                    "【目前對焦模式】",
                    track.getSettings().focusMode
                );
            }
        }

        // 啟動成功後隱藏相機按鈕
        const button =
            document.getElementById("open-cam-btn");

        if (button) {
            button.style.display = "none";
        }

    } catch (error) {

        console.error("【啟動相機】啟動失敗：", error);
        console.error("【啟動相機】錯誤名稱：", error?.name);
        console.error("【啟動相機】錯誤訊息：", error?.message);
        console.error("【啟動相機】錯誤堆疊：", error?.stack);

        alert(
            "相機啟動失敗：\n" +
            (error?.message || "未知錯誤") +
            "\n請查看 Console。"
        );

    } finally {

        // 無論成功或失敗，都解除啟動鎖定
        isStartingScanner = false;
    }
}


/* =========================================
   【功能四：解析電子發票 QR Code】
   搜尋：【解析發票】
   用途：驗證發票格式、取得發票號碼與金額
========================================= */

function parseInvoiceQR(text) {

    // 確認掃描資料為有效文字
    if (typeof text !== "string") {
        return null;
    }

    text = text.trim();

    // 電子發票左側 QR Code 固定資料至少77字元
    if (text.length < 77) {
        return null;
    }

    // 驗證發票號碼、日期、隨機碼及金額欄位
    const invoicePattern =
        /^[A-Z]{2}\d{8}\d{7}\d{4}[0-9A-Fa-f]{16}/;

    // 如果格式不符，直接拒絕
    if (!invoicePattern.test(text)) {
        console.warn("【解析發票】非有效發票格式");
        return null;
    }

    // 取得發票號碼
    const invNum = text.substring(0, 10);

    // 取得發票日期
    const invDate = text.substring(10, 17);

    // 取得十六進位總金額
    const priceHex = text.substring(29, 37);

    // 將十六進位轉換成十進位
    const price = parseInt(priceHex, 16);

    // 確認金額是否有效
    if (!Number.isFinite(price) || price < 0) {
        return null;
    }

    console.log("【解析發票】發票號碼：", invNum);
    console.log("【解析發票】發票日期：", invDate);
    console.log("【解析發票】原始金額：", priceHex);
    console.log("【解析發票】轉換金額：", price);

    return {
        invNum: invNum,
        invDate: invDate,
        price: price
    };
}


/* =========================================
   【功能五：掃描成功】
   搜尋：【掃描成功】
   用途：解析掃描內容、停止相機、顯示結果
========================================= */

async function onScanSuccess(decodedText, decodedResult) {

    // 【測試】確認 QR Code 是否成功辨識
    console.log("【原始掃描資料】", decodedText);
    alert("掃描成功！\n" + decodedText);

    // 避免同一筆資料重複處理
    if (isScanSuccessHandled) {
        return;
    }

    isScanSuccessHandled = true;
    // 確認掃描器存在
    if (!html5QrcodeScanner) {
        console.error("【掃描成功】掃描器不存在");
        isScanSuccessHandled = false;
        return;
    }

    // 解析目前掃描到的資料
const parsedData = parseInvoiceQR(decodedText);

// 如果不是有效發票，忽略並繼續掃描
if (!parsedData) {
    isScanSuccessHandled = false;
    return;
}

// 檢查發票是否已經儲存過
if (savedInvoiceNumbers.has(parsedData.invNum)) {
    console.warn("【掃描成功】此發票已經記錄過");
    isScanSuccessHandled = false;
    return;
}

// 確認資料正確後才保存
currentScanData = parsedData;
    // 取得結果視窗及內容區域
    const modalInfo =
        document.getElementById("modal-info");

    const resultModal =
        document.getElementById("resultModal");

    if (!modalInfo || !resultModal) {
        console.error(
            "【掃描成功】找不到 modal-info 或 resultModal"
        );
        isScanSuccessHandled = false;
        return;
    }

    // 清除上一次的結果
    modalInfo.replaceChildren();

    // 顯示發票號碼
    const invoiceLine = document.createElement("div");
    invoiceLine.textContent =
        "🧾 發票號碼：" + currentScanData.invNum;

    // 顯示金額狀態
    const priceLine = document.createElement("div");
    priceLine.textContent =
    "💰 金額：NT$ " + currentScanData.price;

    // 顯示部分原始掃描內容，方便測試
    const rawDataLine = document.createElement("div");
    rawDataLine.style.fontSize = "12px";
    rawDataLine.style.wordBreak = "break-all";
    rawDataLine.textContent =
        "掃描內容：" + decodedText.substring(0, 100);

    // 把三個元素放進結果視窗
    modalInfo.append(
        invoiceLine,
        priceLine,
        rawDataLine
    );

    try {

        // 掃描成功後停止相機
        if (html5QrcodeScanner.isScanning) {
            await html5QrcodeScanner.stop();
        }

        // 顯示結果視窗
        resultModal.style.display = "flex";

        console.log("【掃描成功】已顯示結果視窗");

    } catch (error) {

        console.error(
            "【掃描成功】停止相機失敗：",
            error
        );

        // 即使停止相機失敗，也嘗試顯示結果
        resultModal.style.display = "flex";
    }
}


/* =========================================
   【功能六：儲存分類】
   搜尋：【儲存分類】
   用途：把目前掃描資料加入畫面上的紀錄
========================================= */

function saveCategory(categoryName) {

    // 取得結果視窗
    const resultModal =
        document.getElementById("resultModal");

    // 取得消費紀錄列表
    const historyList =
        document.getElementById("history-list");

    // 取得沒有紀錄時的提示文字
    const emptyHint =
        document.getElementById("empty-hint");

    // 檢查紀錄列表是否存在
    if (!historyList) {
        console.error("【儲存分類】找不到 history-list");
        return;
    }

    // 確認目前有掃描資料
    if (!currentScanData.invNum) {
        console.warn("【儲存分類】目前沒有可儲存的資料");
        return;
    }
// 再次檢查發票是否已經儲存
if (savedInvoiceNumbers.has(currentScanData.invNum)) {
    alert("這張發票已經記錄過了！");
    return;
}
    // 移除「目前沒有紀錄」的提示
    if (emptyHint) {
        emptyHint.remove();
    }

    // 建立一筆新的消費紀錄
    const newItem = document.createElement("div");
    newItem.className = "history-item";

    // 顯示發票號碼與分類
    const nameSpan = document.createElement("span");
    nameSpan.textContent =
        "🧾 " + currentScanData.invNum +
        " [" + categoryName + "]";

    // 顯示金額
    const priceSpan = document.createElement("span");
    priceSpan.style.fontWeight = "bold";
    priceSpan.style.color = "#ff4757";

    priceSpan.textContent =
        currentScanData.price === null
            ? "金額待確認"
            : "$" + currentScanData.price;

    // 將資料元素放入新紀錄
    newItem.append(nameSpan, priceSpan);

    // 將新紀錄加入網頁
    historyList.appendChild(newItem);
// 將發票號碼加入已儲存清單
savedInvoiceNumbers.add(currentScanData.invNum);
    // 關閉結果視窗
    if (resultModal) {
        resultModal.style.display = "none";
    }

    // 重新顯示相機按鈕
    const openCamBtn =
        document.getElementById("open-cam-btn");

    if (openCamBtn) {
        openCamBtn.style.display = "inline-block";
    }

    // 允許下一張 QR Code 被處理
    isScanSuccessHandled = false;

   
    console.log(
        "【儲存分類】已加入頁面紀錄：",
        currentScanData,
        "分類：",
        categoryName
    );

    // 清除本次掃描資料，避免重複儲存
    currentScanData = {
        invNum: "",
        price: null
    };
}
  
