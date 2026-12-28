
"use strict";

// 旅みやげMAP Ver.3.0
// 旅行データはこの端末内に保存します。

const STORAGE_KEY = "tabimiyage-map-dev-trips";

function loadTrips() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const data = saved ? JSON.parse(saved) : [];
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("旅行データを読み込めません", error);
    return [];
  }
}

let trips = loadTrips();

function saveTrips() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
}

function addTrip(name, date) {
  const tripName = String(name || "").trim();

  if (!tripName) {
    alert("旅行名を入力してください。");
    return false;
  }

  const trip = {
    id: crypto.randomUUID(),
    name: tripName,
    date: date || "",
    createdAt: new Date().toISOString()
  };

  trips.push(trip);
  saveTrips();
  renderTrips();
  return true;
}


async function deleteTrip(id) {
  const trip = trips.find(item => item.id === id);
  if (!trip) return;

  // この旅行に関連する商品を取得
  const relatedProducts = products.filter(
    item => String(item.tripId) === String(id)
  );

  const productIds = new Set(
    relatedProducts.map(item => String(item.id))
  );

  const relatedAllocations = allocations.filter(
    item => productIds.has(String(item.productId))
  );

  const message =
    "「" + trip.name + "」を削除しますか？\n\n" +
    "関連する商品：" + relatedProducts.length + "件\n" +
    "関連する数量割当：" + relatedAllocations.length + "件\n\n" +
    "関連する商品・写真・数量割当も削除されます。";

  if (!confirm(message)) return;

  // 関連する商品を削除
  products = products.filter(
    item => String(item.tripId) !== String(id)
  );

  // 旅行を削除
  trips = trips.filter(item => item.id !== id);

  // 関連する数量割当を削除
  allocations = allocations.filter(
    item => !productIds.has(String(item.productId))
  );

  // データを保存
  saveTrips();
  saveProducts();
  saveAllocations();

  // すべての関連画面を更新
  renderTrips();
  renderProducts();
  renderAllocations();

  // 関連する写真を削除
  let photoError = false;

  for (const product of relatedProducts) {
    try {
      await deletePhoto(product.id);
    } catch (error) {
      photoError = true;
      console.error("写真削除エラー", error);
    }
  }

  if (photoError) {
    alert(
      "旅行と商品は削除されましたが、" +
      "一部の写真データを削除できませんでした。"
    );
  }
}


function renderTrips() {
  const list = document.getElementById("tripList");
  if (!list) return;

  list.replaceChildren();

  if (trips.length === 0) {
    const message = document.createElement("p");
    message.textContent = "旅行はまだ登録されていません。";
    list.appendChild(message);
    return;
  }

  trips.forEach(trip => {
    const card = document.createElement("div");
    card.className = "trip-card";

    const title = document.createElement("strong");
    title.textContent = trip.name;

    const date = document.createElement("p");
    date.textContent = trip.date || "日付未設定";

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "削除";
    button.addEventListener("click", () => deleteTrip(trip.id));

    card.append(title, date, button);
    list.appendChild(card);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("tripForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("tripName").value;
    const date = document.getElementById("tripDate").value;

    if (addTrip(name, date)) {
      form.reset();
    }
  });

  renderTrips();
});



// ===== Ver.3.0 商品管理機能 =====

const PRODUCT_KEY = "tabimiyage-map-dev-products";

function loadProducts() {
  try {
    const saved = localStorage.getItem(PRODUCT_KEY);
    const data = saved ? JSON.parse(saved) : [];
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("商品データを読み込めません", error);
    return [];
  }
}

let products = loadProducts();

function saveProducts() {
  localStorage.setItem(PRODUCT_KEY, JSON.stringify(products));
}

function addProduct(tripId, name, quantity) {
  const productName = String(name || "").trim();
  const count = Number(quantity);

  if (!trips.some(trip => trip.id === tripId)) {
    alert("旅行を選択してください。");
    return false;
  }

  if (!productName || !Number.isSafeInteger(count) || count < 1) {
    alert("商品名と1個以上の購入予定数を入力してください。");
    return false;
  }

  products.push({
    id: crypto.randomUUID(),
    tripId: tripId,
    name: productName,
    quantity: count,
    purchased: 0,
    createdAt: new Date().toISOString()
  });

  saveProducts();
  renderProducts();
  return true;
}

function renderProducts() {
  const select = document.getElementById("productTrip");
  const list = document.getElementById("productList");
  if (!select || !list) return;

  const previous = select.value;
  select.replaceChildren();

  trips.forEach(trip => {
    const option = document.createElement("option");
    option.value = trip.id;
    option.textContent = trip.name;
    select.appendChild(option);
  });

  if (trips.some(trip => trip.id === previous)) {
    select.value = previous;
  }

  list.replaceChildren();

  const selectedId = select.value;
  const selectedProducts = products.filter(
    product => product.tripId === selectedId
  );

  if (selectedProducts.length === 0) {
    const message = document.createElement("p");
    message.textContent = "この旅行の商品はまだ登録されていません。";
    list.appendChild(message);
    return;
  }

  selectedProducts.forEach(product => {
    const card = document.createElement("div");
    card.className = "trip-card";
    card.style.padding = "12px 0";
    card.style.borderBottom = "1px solid #ddd";

    const title = document.createElement("strong");
    title.textContent = product.name;

    const quantity = document.createElement("p");
    quantity.textContent =
      `購入予定 ${product.quantity}個 / 購入済み ${product.purchased}個`;

    card.append(title, quantity);
    list.appendChild(card);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("productForm");
  const select = document.getElementById("productTrip");
  if (!form || !select) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("productName").value;
    const quantity = document.getElementById("productQuantity").value;

    if (addProduct(select.value, name, quantity)) {
      document.getElementById("productName").value = "";
      document.getElementById("productQuantity").value = "1";
    }
  });

  select.addEventListener("change", renderProducts);
  renderProducts();
});

// 旅行登録・削除時に商品表示も更新する
const originalRenderTrips = renderTrips;
renderTrips = function () {
  originalRenderTrips();
  renderProducts();
};

// ===== Ver.3.0 商品編集・購入数量管理 =====

// 購入済み数量を増減する
function changePurchased(id, amount) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const current = Number(product.purchased) || 0;
  const limit = Number(product.quantity) || 0;

  product.purchased = Math.max(
    0,
    Math.min(limit, current + amount)
  );

  saveProducts();
  renderProducts();
}

// 商品名・購入予定数量を編集する

function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const name = prompt("商品名を編集", product.name);
  if (name === null) return;

  const newName = name.trim();
  if (!newName) {
    alert("商品名を入力してください。");
    return;
  }

  const quantity = prompt(
    "購入予定数量を入力",
    String(product.quantity)
  );
  if (quantity === null) return;

  const count = Number(quantity);
  if (!Number.isSafeInteger(count) || count < 1) {
    alert("1以上の整数を入力してください。");
    return;
  }

  // 配布先への割当済み数量を確認
  const allocated = getAllocatedQuantity(product.id);

  if (count < allocated) {
    alert(
      "予定数量を変更できません。\n\n" +
      "現在の割当済み数量：" + allocated + "個\n" +
      "変更しようとした数量：" + count + "個\n\n" +
      "予定数量を減らす場合は、先に配布先への割当数量を調整してください。"
    );
    return;
  }

  product.name = newName;
  product.quantity = count;
  product.purchased = Math.min(product.purchased, count);

  saveProducts();
  renderProducts();
}

// 商品を削除する
function deleteProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  if (!confirm(`「${product.name}」を削除しますか？`)) {
    return;
  }

  products = products.filter(item => item.id !== id);
  saveProducts();
  renderProducts();
}

// 商品一覧を操作ボタン付きに更新
renderProducts = function () {
  const select = document.getElementById("productTrip");
  const list = document.getElementById("productList");
  if (!select || !list) return;

  const previous = select.value;
  select.replaceChildren();

  trips.forEach(trip => {
    const option = document.createElement("option");
    option.value = trip.id;
    option.textContent = trip.name;
    select.appendChild(option);
  });

  if (trips.some(trip => trip.id === previous)) {
    select.value = previous;
  }

  list.replaceChildren();

  const selectedProducts = products.filter(
    product => product.tripId === select.value
  );

  if (selectedProducts.length === 0) {
    const message = document.createElement("p");
    message.textContent =
      "この旅行の商品はまだ登録されていません。";
    list.appendChild(message);
    return;
  }

  selectedProducts.forEach(product => {
    const card = document.createElement("div");
    card.style.padding = "14px 0";
    card.style.borderBottom = "1px solid #ddd";

    const title = document.createElement("strong");
    title.textContent = product.name;

    const quantity = document.createElement("p");
    quantity.textContent =
      `購入予定 ${product.quantity}個 / 購入済み ${product.purchased}個`;

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.flexWrap = "wrap";
    actions.style.gap = "8px";

    const buttons = [
      ["−1", () => changePurchased(product.id, -1)],
      ["＋1", () => changePurchased(product.id, 1)],
      ["編集", () => editProduct(product.id)],
      ["削除", () => deleteProduct(product.id)]
    ];

    buttons.forEach(([label, action]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.style.padding = "8px 12px";
      button.style.border = "1px solid #ccc";
      button.style.borderRadius = "8px";
      button.style.background = "#fff";
      button.addEventListener("click", action);
      actions.appendChild(button);
    });

    card.append(title, quantity, actions);
    list.appendChild(card);
  });
};

// ===== Ver.3.0 Googleマップ店舗リンク =====

// GoogleマップのURLを確認する
function validMapLink(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();

    return url.protocol === "https:" &&
      (
        host === "maps.app.goo.gl" ||
        host === "goo.gl" ||
        host === "google.com" ||
        host.endsWith(".google.com") ||
        host === "google.co.jp" ||
        host.endsWith(".google.co.jp")
      );
  } catch {
    return false;
  }
}

// 店舗のGoogleマップURLを登録・変更する
function editMapLink(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const input = prompt(
    "Googleマップの店舗URLを入力してください",
    product.mapLink || ""
  );

  if (input === null) return;

  const url = input.trim();

  if (url && !validMapLink(url)) {
    alert("Googleマップの共有URLを入力してください。");
    return;
  }

  product.mapLink = url;
  saveProducts();
  renderProducts();
}

// Googleマップで店舗を開く
function openMapLink(id) {
  const product = products.find(item => item.id === id);
  if (!product || !validMapLink(product.mapLink || "")) {
    alert("店舗のGoogleマップURLが登録されていません。");
    return;
  }

  window.open(product.mapLink, "_blank", "noopener,noreferrer");
}

// 既存の商品一覧表示に店舗ボタンを追加する
const previousRenderProducts = renderProducts;

renderProducts = function () {
  previousRenderProducts();

  const list = document.getElementById("productList");
  if (!list) return;

  const selectedTripId =
    document.getElementById("productTrip")?.value;

  const cards = Array.from(list.children);
  const selectedProducts = products.filter(
    product => product.tripId === selectedTripId
  );

  selectedProducts.forEach((product, index) => {
    const card = cards[index];
    if (!card) return;

    const actions = card.lastElementChild;
    if (!actions) return;

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "📍 店舗URL登録";
    editButton.style.padding = "8px 12px";
    editButton.style.border = "1px solid #ccc";
    editButton.style.borderRadius = "8px";
    editButton.style.background = "#fff";
    editButton.addEventListener(
      "click",
      () => editMapLink(product.id)
    );
    actions.appendChild(editButton);

    if (validMapLink(product.mapLink || "")) {
      const mapButton = document.createElement("button");
      mapButton.type = "button";
      mapButton.textContent = "🗺️ 地図を開く";
      mapButton.style.padding = "8px 12px";
      mapButton.style.border = "1px solid #ccc";
      mapButton.style.borderRadius = "8px";
      mapButton.style.background = "#fff";
      mapButton.addEventListener(
        "click",
        () => openMapLink(product.id)
      );
      actions.appendChild(mapButton);
    }
  });
};

// ===== Ver.3.0 商品写真管理 =====
// 写真はIndexedDBに保存します。

const PHOTO_DB_NAME = "tabimiyage-map-dev-photos";
const PHOTO_STORE = "photos";

function openPhotoDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PHOTO_DB_NAME, 1);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function savePhoto(productId, file) {
  const db = await openPhotoDB();

  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readwrite");
      tx.objectStore(PHOTO_STORE).put(file, productId);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function getPhoto(productId) {
  const db = await openPhotoDB();

  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readonly");
      const request = tx.objectStore(PHOTO_STORE).get(productId);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function deletePhoto(productId) {
  const db = await openPhotoDB();

  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readwrite");
      tx.objectStore(PHOTO_STORE).delete(productId);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

// 写真の選択・撮影・変更
function selectProductPhoto(productId) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";

  input.addEventListener("change", async () => {
    const file = input.files?.[0];
    if (!file) return;

    try {
      await savePhoto(productId, file);
      renderProducts();
    } catch (error) {
      console.error(error);
      alert("写真を保存できませんでした。");
    }
  });

  input.click();
}

// 写真の削除
async function removeProductPhoto(productId) {
  if (!confirm("この商品の写真を削除しますか？")) {
    return;
  }

  try {
    await deletePhoto(productId);
    renderProducts();
  } catch (error) {
    console.error(error);
    alert("写真を削除できませんでした。");
  }
}

// 商品一覧に写真と操作ボタンを追加
const renderProductsBeforePhotos = renderProducts;

renderProducts = function () {
  renderProductsBeforePhotos();

  const list = document.getElementById("productList");
  const select = document.getElementById("productTrip");
  if (!list || !select) return;

  const selectedProducts = products.filter(
    product => product.tripId === select.value
  );

  const cards = Array.from(list.children);

  selectedProducts.forEach(async (product, index) => {
    const card = cards[index];
    if (!card) return;

    const photoArea = document.createElement("div");
    photoArea.style.margin = "10px 0";

    const actions = card.lastElementChild;

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.textContent = "📷 写真を登録・変更";
    addButton.style.padding = "8px 12px";
    addButton.style.marginRight = "8px";
    addButton.addEventListener(
      "click",
      () => selectProductPhoto(product.id)
    );

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "写真を削除";
    removeButton.style.padding = "8px 12px";
    removeButton.addEventListener(
      "click",
      () => removeProductPhoto(product.id)
    );

    if (actions) {
      actions.append(addButton, removeButton);
    }

    card.insertBefore(photoArea, actions);

    try {
      const file = await getPhoto(product.id);
      if (!file || !card.isConnected) return;

      const image = document.createElement("img");
      const url = URL.createObjectURL(file);

      image.src = url;
      image.alt = product.name;
      image.style.width = "120px";
      image.style.height = "120px";
      image.style.objectFit = "cover";
      image.style.borderRadius = "10px";

      image.onload = () => URL.revokeObjectURL(url);
      image.onerror = () => URL.revokeObjectURL(url);

      photoArea.appendChild(image);
    } catch (error) {
      console.error("写真の読み込みに失敗", error);
    }
  });
};

// ===== Ver.3.0 Web画像貼り付け機能 =====

async function pasteProductPhoto(productId) {
  if (!navigator.clipboard || !navigator.clipboard.read) {
    alert("このブラウザは画像の貼り付けに対応していません。");
    return;
  }

  try {
    const items = await navigator.clipboard.read();

    for (const item of items) {
      const imageType = item.types.find(
        type => type.startsWith("image/")
      );

      if (!imageType) continue;

      const blob = await item.getType(imageType);
      await savePhoto(productId, blob);

      renderProducts();
      alert("画像を登録しました。");
      return;
    }

    alert(
      "コピーされた画像が見つかりません。\n" +
      "Webサイトの画像を右クリックして「画像をコピー」を選んでください。"
    );
  } catch (error) {
    console.error("画像貼り付けエラー", error);
    alert(
      "画像を貼り付けできませんでした。\n" +
      "ブラウザのクリップボードへのアクセスを許可してください。"
    );
  }
}

// 商品一覧に画像貼り付けボタンを追加
const renderProductsBeforePaste = renderProducts;

renderProducts = function () {
  renderProductsBeforePaste();

  const list = document.getElementById("productList");
  const select = document.getElementById("productTrip");

  if (!list || !select) return;

  const selectedProducts = products.filter(
    product => product.tripId === select.value
  );

  const cards = Array.from(list.children);

  selectedProducts.forEach((product, index) => {
    const card = cards[index];
    if (!card) return;

    const actions = card.lastElementChild;
    if (!actions) return;

    const pasteButton = document.createElement("button");
    pasteButton.type = "button";
    pasteButton.textContent = "📋 画像を貼り付け";
    pasteButton.style.padding = "8px 12px";
    pasteButton.style.marginTop = "8px";
    pasteButton.style.marginRight = "8px";

    pasteButton.addEventListener("click", () => {
      pasteProductPhoto(product.id);
    });

    actions.appendChild(pasteButton);
  });
};

// ===== Ver.3.0 JSONバックアップ機能 =====

// 写真データをJSONに保存できる形式へ変換
function photoToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);

    reader.readAsDataURL(blob);
  });
}

// 写真を含むバックアップを作成
async function createBackup() {
  const button = document.getElementById("backupButton");

  if (button) {
    button.disabled = true;
    button.textContent = "バックアップ作成中...";
  }

  try {
    const photoData = {};

    // 商品ごとに写真を読み込む
    for (const product of products) {
      const photo = await getPhoto(product.id);

      if (photo) {
        photoData[product.id] = await photoToDataURL(photo);
      }
    }

const backup = {
  app: "tabimiyage-map",
  version: "3.0",
  backupVersion: 2,
  createdAt: new Date().toISOString(),
  trips: trips,
  products: products,
  photos: photoData,
  recipients: recipients,
  allocations: allocations
};

    const json = JSON.stringify(backup, null, 2);

    const blob = new Blob(
      [json],
      { type: "application/json;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const date = new Date();
    const dateText =
      date.getFullYear() + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");

    const link = document.createElement("a");
    link.href = url;
    link.download = "tabimiyage-backup-" + dateText + ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    // ダウンロード開始後にURLを解放
    setTimeout(() => URL.revokeObjectURL(url), 60000);

  } catch (error) {
    console.error("バックアップ作成エラー", error);
    alert("バックアップを作成できませんでした。");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "💾 バックアップを保存";
    }
  }
}

// バックアップボタンを表示する
function addBackupButton() {
  const main = document.querySelector("main");
  if (!main || document.getElementById("backupButton")) return;

  const section = document.createElement("section");
  section.className = "card";
  section.style.marginTop = "20px";

  const heading = document.createElement("h2");
  heading.textContent = "データのバックアップ";

  const description = document.createElement("p");
  description.textContent =
    "旅行・商品・写真をまとめてJSONファイルに保存します。";

  const button = document.createElement("button");
  button.id = "backupButton";
  button.type = "button";
  button.textContent = "💾 バックアップを保存";
  button.style.padding = "12px 20px";
  button.style.background = "#176b57";
  button.style.color = "white";
  button.style.border = "0";
  button.style.borderRadius = "8px";

  button.addEventListener("click", createBackup);

  section.append(heading, description, button);
  main.appendChild(section);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", addBackupButton);
} else {
  addBackupButton();
}

// ===== Ver.3.0 JSONバックアップ復元機能 =====

function dataURLToBlob(dataURL) {
  const parts = dataURL.split(",");
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64$/.exec(parts[0]);

  if (!match || parts.length !== 2) {
    throw new Error("写真データの形式が不正です。");
  }

  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new Blob([bytes], { type: match[1] });
}

// JSONファイルを選択して内容を確認
async function selectBackupFile() {
    const oldLog = document.getElementById("restoreDebugLog");
  if (oldLog) oldLog.remove();

  const debugLog = document.createElement("pre");
  debugLog.id = "restoreDebugLog";
  debugLog.style.cssText =
    "background:#fff3cd;color:#333;padding:12px;" +
    "border:2px solid #d97706;border-radius:8px;" +
    "white-space:pre-wrap;font-size:13px;";

  document.querySelector("main").prepend(debugLog);

  function debugStep(message) {
    debugLog.textContent += message + "\n";
  }

  debugStep("【復元診断ログ】");
  debugStep("① 復元ボタン押下：正常");
const oldInput = document.getElementById("restoreFileInput");
if (oldInput) oldInput.remove();
const input = document.createElement("input");
input.id = "restoreFileInput";
input.type = "file";
input.accept = ".json,application/json";
input.style.display = "none";
document.body.appendChild(input);

  input.addEventListener("change", async () => {
        debugStep("③ ファイル選択イベント検知：正常");
    const file = input.files?.[0];
    if (!file) return;

    try {
            debugStep("④ JSONファイル読み込み開始");
      const backup = JSON.parse(await file.text());
            debugStep("⑤ JSON読み込み・解析：正常");

      // バックアップデータの事前検証
      validateBackupBasic(backup);
      validateBackupTripsAndProducts(backup);
      validateBackupRecipientsAndAllocations(backup);
      validateBackupQuantities(backup);
            debugStep("⑥ データ整合性検証：正常");

      // 写真データの事前変換
      const restoredPhotos = new Map();

      for (const [id, dataURL] of Object.entries(backup.photos)) {
        const product = backup.products.find(
          item => String(item.id) === id
        );

        if (
          typeof dataURL !== "string" ||
          !product
        ) {
          throw new Error(
            "写真と商品の対応が不正です。"
          );
        }

        restoredPhotos.set(
          product.id,
          dataURLToBlob(dataURL)
        );
      }
      debugStep("⑦ 写真データ変換：正常");
      // 復元前の確認メッセージ
      const message = await buildRestoreConfirmMessage(
        backup,
        restoredPhotos
      );
      debugStep("⑧ 確認メッセージ生成：正常");
      debugStep("⑨ 確認ダイアログ呼び出し開始");
      if (!confirm(message)) return;

      // 完全復元処理
      await restoreCompleteBackupData(
        backup,
        restoredPhotos
      );

      alert("バックアップから復元しました。");

      location.reload();

    } catch (error) {
            debugStep("エラー発生：" + error.message);
      console.error("バックアップ復元エラー", error);

      alert(
        "復元できませんでした。\n" +
        error.message
      );
    }
  });
  debugStep("② ファイル選択画面の呼び出し開始");
  input.click();
}

// 旅行・商品・写真を復元
async function restoreBackupData(backup, restoredPhotos) {
  const db = await openPhotoDB();

  try {
    // 写真を1回のトランザクションで置き換える
    await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, "readwrite");
      const store = tx.objectStore(PHOTO_STORE);

      store.clear();

      for (const [id, blob] of restoredPhotos) {
        store.put(blob, id);
      }

      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });

    // 写真保存後に旅行・商品を置き換える
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(backup.trips)
    );

    localStorage.setItem(
      PRODUCT_KEY,
      JSON.stringify(backup.products)
    );

  } finally {
    db.close();
  }
}

// 復元ボタンを追加
function addRestoreButton() {
  const backupButton = document.getElementById("backupButton");
  if (!backupButton || document.getElementById("restoreButton")) return;

  const restoreButton = document.createElement("button");
  restoreButton.id = "restoreButton";
  restoreButton.type = "button";
  restoreButton.textContent = "📂 バックアップから復元";
  restoreButton.style.padding = "12px 20px";
  restoreButton.style.margin = "10px";
  restoreButton.style.background = "#ffffff";
  restoreButton.style.color = "#176b57";
  restoreButton.style.border = "1px solid #176b57";
  restoreButton.style.borderRadius = "8px";

  restoreButton.addEventListener("click", selectBackupFile);

  backupButton.parentElement.appendChild(restoreButton);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", addRestoreButton);
} else {
  addRestoreButton();
}

// ===== Ver.3.0 おみやげ配布先管理 =====

const RECIPIENT_KEY = "tabimiyage-map-dev-recipients";

// 配布先データを読み込む
function loadRecipients() {
  try {
    const data = JSON.parse(
      localStorage.getItem(RECIPIENT_KEY) || "[]"
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("配布先データの読み込みエラー", error);
    return [];
  }
}

let recipients = loadRecipients();

// 配布先データを保存する
function saveRecipients() {
  localStorage.setItem(
    RECIPIENT_KEY,
    JSON.stringify(recipients)
  );
}

// 配布先を登録する
function addRecipient(name) {
  const trimmedName = name.trim();

  if (!trimmedName) {
    alert("配布先の名前を入力してください。");
    return;
  }

  if (recipients.some(
    recipient => recipient.name === trimmedName
  )) {
    alert("同じ名前の配布先が登録されています。");
    return;
  }

  recipients.push({
    id: crypto.randomUUID(),
    name: trimmedName
  });

  saveRecipients();
  renderRecipients();
}

// 配布先を削除する
function deleteRecipient(id) {
  const recipient = recipients.find(
    item => item.id === id
  );

  if (!recipient) return;

  if (!confirm(
    "「" + recipient.name + "」を削除しますか？"
  )) {
    return;
  }

  recipients = recipients.filter(
    item => item.id !== id
  );

  saveRecipients();
  renderRecipients();
}

// 配布先一覧を表示する
function renderRecipients() {
  const list = document.getElementById("recipientList");
  if (!list) return;

  list.replaceChildren();

  if (recipients.length === 0) {
    const message = document.createElement("p");
    message.textContent = "配布先はまだ登録されていません。";
    list.appendChild(message);
    return;
  }

  recipients.forEach(recipient => {
    const row = document.createElement("div");

    row.style.display = "flex";
    row.style.justifyContent = "space-between";
    row.style.alignItems = "center";
    row.style.gap = "12px";
    row.style.padding = "12px 0";
    row.style.borderBottom = "1px solid #dddddd";

    const name = document.createElement("span");
    name.textContent = recipient.name;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "削除";
    button.style.padding = "8px 12px";

    button.addEventListener("click", () => {
      deleteRecipient(recipient.id);
    });

    row.append(name, button);
    list.appendChild(row);
  });
}

// 配布先登録画面を追加する
function addRecipientSection() {
  const main = document.querySelector("main");

  if (!main || document.getElementById("recipientForm")) {
    return;
  }

  const section = document.createElement("section");
  section.className = "card";
  section.style.marginTop = "20px";

  const heading = document.createElement("h2");
  heading.textContent = "🎁 おみやげの配布先";

  const form = document.createElement("form");
  form.id = "recipientForm";

  const input = document.createElement("input");
  input.id = "recipientName";
  input.type = "text";
  input.placeholder = "例：家族、友人A、会社";
  input.required = true;
  input.style.width = "100%";
  input.style.padding = "12px";
  input.style.marginBottom = "12px";

  const button = document.createElement("button");
  button.type = "submit";
  button.textContent = "配布先を登録";
  button.style.padding = "12px 20px";
  button.style.background = "#176b57";
  button.style.color = "white";
  button.style.border = "0";
  button.style.borderRadius = "8px";

  const list = document.createElement("div");
  list.id = "recipientList";
  list.style.marginTop = "20px";

  form.append(input, button);
  section.append(heading, form, list);
  main.appendChild(section);

  form.addEventListener("submit", event => {
    event.preventDefault();
    addRecipient(input.value);
    input.value = "";
  });

  renderRecipients();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    addRecipientSection
  );
} else {
  addRecipientSection();
}

// ===== Ver.3.0 商品ごとの配布先・数量管理 =====

const ALLOCATION_KEY = "tabimiyage-map-dev-allocations";

function loadAllocations() {
  try {
    const data = JSON.parse(
      localStorage.getItem(ALLOCATION_KEY) || "[]"
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("割当データ読み込みエラー", error);
    return [];
  }
}

let allocations = loadAllocations();

function saveAllocations() {
  localStorage.setItem(
    ALLOCATION_KEY,
    JSON.stringify(allocations)
  );
}

// 商品に割り当てられた数量の合計
function getAllocatedQuantity(productId) {
  return allocations
    .filter(item => String(item.productId) === String(productId))
    .reduce((sum, item) => sum + item.quantity, 0);
}

// 配布先と数量を登録
function addAllocation(productId, recipientId, quantity) {
  const product = products.find(
    item => String(item.id) === String(productId)
  );
  const recipient = recipients.find(
    item => item.id === recipientId
  );

  if (!product || !recipient) {
    alert("商品または配布先が見つかりません。");
    return;
  }

  const count = Number(quantity);
  if (!Number.isSafeInteger(count) || count < 1) {
    alert("数量は1以上の整数で入力してください。");
    return;
  }

  const total = Number(product.quantity);
  if (
    !Number.isSafeInteger(total) ||
    getAllocatedQuantity(product.id) + count > total
  ) {
    alert("商品の予定数量を超えて割り当てることはできません。");
    return;
  }

  const existing = allocations.find(
    item =>
      String(item.productId) === String(product.id) &&
      item.recipientId === recipientId
  );

  if (existing) {
    existing.quantity += count;
  } else {
    allocations.push({
      id: crypto.randomUUID(),
      productId: product.id,
      recipientId,
      quantity: count
    });
  }

  saveAllocations();
  renderAllocations();
}

// 割当を削除
function deleteAllocation(id) {
  if (!confirm("この割当を削除しますか？")) return;

  allocations = allocations.filter(item => item.id !== id);
  saveAllocations();
  renderAllocations();
}

// 割当管理画面を表示
function renderAllocations() {
  const area = document.getElementById("allocationArea");
  if (!area) return;

  area.replaceChildren();

  if (products.length === 0) {
    area.textContent = "商品を登録すると割当ができます。";
    return;
  }

  products.forEach(product => {
    const card = document.createElement("div");
    card.style.padding = "15px";
    card.style.marginBottom = "15px";
    card.style.border = "1px solid #dddddd";
    card.style.borderRadius = "8px";

    const heading = document.createElement("h3");
    heading.textContent = product.name;
    card.appendChild(heading);

    const allocated = getAllocatedQuantity(product.id);
    const remaining = Number(product.quantity) - allocated;

    const summary = document.createElement("p");
    summary.textContent =
      "予定：" + product.quantity + "個 / " +
      "割当済：" + allocated + "個 / " +
      "未割当：" + remaining + "個";
    card.appendChild(summary);

    const related = allocations.filter(
      item => String(item.productId) === String(product.id)
    );

    related.forEach(item => {
      const recipient = recipients.find(
        r => r.id === item.recipientId
      );

      const row = document.createElement("div");
      row.style.padding = "6px 0";

      const label = document.createElement("span");
      label.textContent =
        (recipient ? recipient.name : "削除済みの配布先") +
        "：" + item.quantity + "個 ";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "割当削除";
      remove.addEventListener("click", () => {
        deleteAllocation(item.id);
      });

      row.append(label, remove);
      card.appendChild(row);
    });

    if (recipients.length > 0) {
      const form = document.createElement("form");

      const select = document.createElement("select");
      recipients.forEach(recipient => {
        const option = document.createElement("option");
        option.value = recipient.id;
        option.textContent = recipient.name;
        select.appendChild(option);
      });

      const input = document.createElement("input");
      input.type = "number";
      input.inputMode = "numeric";
      input.min = "1";
      input.step = "1";
      input.value = "1";
      input.required = true;
      input.style.width = "70px";
      input.style.margin = "8px";

      const button = document.createElement("button");
      button.type = "submit";
      button.textContent = "割り当てる";

      form.append(select, input, button);
      form.addEventListener("submit", event => {
        event.preventDefault();
        addAllocation(product.id, select.value, input.value);
      });

      card.appendChild(form);
    }

    area.appendChild(card);
  });
}

// 割当管理セクションを追加
function addAllocationSection() {
  const main = document.querySelector("main");
  if (!main || document.getElementById("allocationArea")) return;

  const section = document.createElement("section");
  section.className = "card";
  section.style.marginTop = "20px";

  const heading = document.createElement("h2");
  heading.textContent = "📦 商品の配布先・数量割当";

  const area = document.createElement("div");
  area.id = "allocationArea";

  section.append(heading, area);
  main.appendChild(section);

  renderAllocations();
}

// 商品一覧を更新したとき、割当画面も更新
const previousRenderProductsForAllocation = renderProducts;
renderProducts = function() {
  previousRenderProductsForAllocation();
  renderAllocations();
};

// 配布先一覧を更新したとき、割当画面も更新
const previousRenderRecipientsForAllocation = renderRecipients;
renderRecipients = function() {
  previousRenderRecipientsForAllocation();
  renderAllocations();
};

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    addAllocationSection
  );
} else {
  addAllocationSection();
}

// ===== Ver.3.0 データ整合性管理 =====

// 存在しない商品・配布先の割当を整理する
function cleanupAllocations() {
  const validProductIds = new Set(
    products.map(product => String(product.id))
  );

  const validRecipientIds = new Set(
    recipients.map(recipient => recipient.id)
  );

  const before = allocations.length;

  allocations = allocations.filter(item =>
    validProductIds.has(String(item.productId)) &&
    validRecipientIds.has(item.recipientId)
  );

  if (before !== allocations.length) {
    saveAllocations();
  }
}

// 割当済みの配布先を削除する場合は確認する
deleteRecipient = function(id) {
  const recipient = recipients.find(
    item => item.id === id
  );

  if (!recipient) return;

  const related = allocations.filter(
    item => item.recipientId === id
  );

  const total = related.reduce(
    (sum, item) => sum + item.quantity, 0
  );

  let message =
    "「" + recipient.name + "」を削除しますか？";

  if (related.length > 0) {
    message +=
      "\n\n関連する商品割当：" + related.length + "件" +
      "\n割当数量：" + total + "個" +
      "\n\n関連する割当情報も削除されます。";
  }

  if (!confirm(message)) return;

  recipients = recipients.filter(
    item => item.id !== id
  );

  saveRecipients();
  cleanupAllocations();
  renderRecipients();
  renderAllocations();
};

// 商品保存時に不要な割当を整理する
const previousSaveProductsForIntegrity = saveProducts;

saveProducts = function() {
  previousSaveProductsForIntegrity();
  cleanupAllocations();
};

// 商品一覧の更新時にも整合性を確認する
const previousRenderProductsForIntegrity = renderProducts;

renderProducts = function() {
  cleanupAllocations();
  previousRenderProductsForIntegrity();
};

// 起動時にデータの整合性を確認する
function initializeAllocationIntegrity() {
  cleanupAllocations();
  renderAllocations();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initializeAllocationIntegrity
  );
} else {
  initializeAllocationIntegrity();
}

// ===== Ver.3.0 不要な商品データの整理 =====

// 存在しない旅行に紐付く商品を検出
function findOrphanProducts() {
  const validTripIds = new Set(
    trips.map(trip => String(trip.id))
  );

  return products.filter(
    product => !validTripIds.has(String(product.tripId))
  );
}

// 不要な商品・写真・割当情報を整理
async function cleanupOrphanProducts() {
  const orphanProducts = findOrphanProducts();

  if (orphanProducts.length === 0) {
    alert("不要な商品データはありません。");
    return;
  }

  const names = orphanProducts
    .map(product => "・" + product.name)
    .join("\n");

  const message =
    "存在しない旅行に紐付く商品が見つかりました。\n\n" +
    names + "\n\n" +
    "対象商品：" + orphanProducts.length + "件\n\n" +
    "対象の商品・写真・数量割当を削除します。\n" +
    "正常な旅行や商品、配布先は削除しません。\n\n" +
    "整理を実行しますか？";

  if (!confirm(message)) return;

  const orphanIds = new Set(
    orphanProducts.map(product => String(product.id))
  );

  products = products.filter(
    product => !orphanIds.has(String(product.id))
  );

  allocations = allocations.filter(
    item => !orphanIds.has(String(item.productId))
  );

  saveProducts();
  saveAllocations();

  renderTrips();
  renderProducts();
  renderAllocations();

  let photoErrors = 0;

  for (const product of orphanProducts) {
    try {
      await deletePhoto(product.id);
    } catch (error) {
      photoErrors++;
      console.error("不要な写真の削除エラー", error);
    }
  }

  alert(
    orphanProducts.length + "件の商品データを整理しました。" +
    (photoErrors > 0
      ? "\n一部の写真を削除できませんでした。"
      : "")
  );
}

// データ整理ボタンを追加
function addOrphanCleanupButton() {
  const backupButton = document.getElementById("backupButton");

  if (
    !backupButton ||
    document.getElementById("orphanCleanupButton")
  ) return;

  const button = document.createElement("button");

  button.id = "orphanCleanupButton";
  button.type = "button";
  button.textContent = "不要なデータを確認・整理";
  button.style.padding = "12px 20px";
  button.style.margin = "10px";
  button.style.background = "#ffffff";
  button.style.color = "#555555";
  button.style.border = "1px solid #aaaaaa";
  button.style.borderRadius = "8px";

  button.addEventListener("click", cleanupOrphanProducts);

  backupButton.parentElement.appendChild(button);
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    addOrphanCleanupButton
  );
} else {
  addOrphanCleanupButton();
}
// STEP 14-E バックアップデータの基本検証
function validateBackupBasic(backup) {
  if (
    !backup ||
    typeof backup !== "object" ||
    backup.app !== "tabimiyage-map" ||
    backup.version !== "3.0" ||
    ![1, 2].includes(backup.backupVersion) ||
    !Array.isArray(backup.trips) ||
    !Array.isArray(backup.products) ||
    !backup.photos ||
    typeof backup.photos !== "object" ||
    Array.isArray(backup.photos)
  ) {
    throw new Error(
      "対応していないバックアップファイルです。"
    );
  }

  if (backup.backupVersion === 2) {
    if (
      !Array.isArray(backup.recipients) ||
      !Array.isArray(backup.allocations)
    ) {
      throw new Error(
        "配布先または数量割当データが不正です。"
      );
    }
  }

  return true;
}
// STEP 14-E 旅行・商品の整合性検証
function validateBackupTripsAndProducts(backup) {
  const tripIds = new Set();
  const productIds = new Set();

  function validId(id) {
    return (
      (typeof id === "string" && id.trim() !== "") ||
      Number.isSafeInteger(id)
    );
  }

  for (const trip of backup.trips) {
    if (
      !trip ||
      !validId(trip.id) ||
      typeof trip.name !== "string" ||
      trip.name.trim() === ""
    ) {
      throw new Error("旅行データが不正です。");
    }

    const id = String(trip.id);

    if (tripIds.has(id)) {
      throw new Error("旅行IDが重複しています。");
    }

    tripIds.add(id);
  }

  for (const product of backup.products) {
    if (
      !product ||
      !validId(product.id) ||
      typeof product.name !== "string" ||
      product.name.trim() === ""
    ) {
      throw new Error("商品データが不正です。");
    }

    const id = String(product.id);

    if (productIds.has(id)) {
      throw new Error("商品IDが重複しています。");
    }

    if (
      !validId(product.tripId) ||
      !tripIds.has(String(product.tripId))
    ) {
      throw new Error(
        "商品「" + product.name +
        "」に対応する旅行が存在しません。"
      );
    }

    productIds.add(id);
  }

  return true;
}
// STEP 14-E 配布先・数量割当の整合性検証
function validateBackupRecipientsAndAllocations(backup) {
  if (backup.backupVersion === 1) {
    return true;
  }

  const recipientIds = new Set();
  const allocationIds = new Set();
  const allocationPairs = new Set();

  const productIds = new Set(
    backup.products.map(product => String(product.id))
  );

  for (const recipient of backup.recipients) {
    if (
      !recipient ||
      typeof recipient.id !== "string" ||
      recipient.id.trim() === "" ||
      typeof recipient.name !== "string" ||
      recipient.name.trim() === ""
    ) {
      throw new Error("配布先データが不正です。");
    }

    if (recipientIds.has(recipient.id)) {
      throw new Error("配布先IDが重複しています。");
    }

    recipientIds.add(recipient.id);
  }

  for (const allocation of backup.allocations) {
    if (
      !allocation ||
      typeof allocation.id !== "string" ||
      allocation.id.trim() === ""
    ) {
      throw new Error("数量割当データが不正です。");
    }

    if (allocationIds.has(allocation.id)) {
      throw new Error("数量割当IDが重複しています。");
    }

    if (!productIds.has(String(allocation.productId))) {
      throw new Error(
        "数量割当に対応する商品が存在しません。"
      );
    }

    if (!recipientIds.has(allocation.recipientId)) {
      throw new Error(
        "数量割当に対応する配布先が存在しません。"
      );
    }

    const pair = JSON.stringify([
      String(allocation.productId),
      allocation.recipientId
    ]);

    if (allocationPairs.has(pair)) {
      throw new Error(
        "同じ商品と配布先の割当が重複しています。"
      );
    }

    allocationIds.add(allocation.id);
    allocationPairs.add(pair);
  }

  return true;
}
// STEP 14-E 数量の整合性検証
function validateBackupQuantities(backup) {
  const plannedQuantities = new Map();
  const allocatedQuantities = new Map();

  for (const product of backup.products) {
    if (
      !Number.isSafeInteger(product.quantity) ||
      product.quantity < 1
    ) {
      throw new Error(
        "商品「" + product.name +
        "」の予定数量が不正です。"
      );
    }

    if (
      !Number.isSafeInteger(product.purchased) ||
      product.purchased < 0 ||
      product.purchased > product.quantity
    ) {
      throw new Error(
        "商品「" + product.name +
        "」の購入済み数量が不正です。"
      );
    }

    plannedQuantities.set(
      String(product.id),
      product.quantity
    );
  }

  if (backup.backupVersion === 1) {
    return true;
  }

  for (const allocation of backup.allocations) {
    if (
      !Number.isSafeInteger(allocation.quantity) ||
      allocation.quantity < 1
    ) {
      throw new Error("割当数量が不正です。");
    }

    const productId = String(allocation.productId);

    if (!plannedQuantities.has(productId)) {
      throw new Error(
        "数量割当に対応する商品が存在しません。"
      );
    }

    const total =
      (allocatedQuantities.get(productId) || 0) +
      allocation.quantity;

    if (
      !Number.isSafeInteger(total) ||
      total > plannedQuantities.get(productId)
    ) {
      throw new Error(
        "割当数量の合計が予定数量を超えています。"
      );
    }

    allocatedQuantities.set(productId, total);
  }

  return true;
}
// STEP 14-F 復元用の保存データを準備
function prepareBackupStorageData(backup) {
  const restoredRecipients =
    backup.backupVersion === 2
      ? backup.recipients
      : [];

  const restoredAllocations =
    backup.backupVersion === 2
      ? backup.allocations
      : [];

  if (
    !Array.isArray(restoredRecipients) ||
    !Array.isArray(restoredAllocations)
  ) {
    throw new Error(
      "配布先または数量割当データが不正です。"
    );
  }

  return [
    [
      STORAGE_KEY,
      JSON.stringify(backup.trips)
    ],
    [
      PRODUCT_KEY,
      JSON.stringify(backup.products)
    ],
    [
      RECIPIENT_KEY,
      JSON.stringify(restoredRecipients)
    ],
    [
      ALLOCATION_KEY,
      JSON.stringify(restoredAllocations)
    ]
  ];
}
// STEP 14-F 完全復元処理
async function restoreCompleteBackupData(
  backup,
  restoredPhotos
) {
  validateBackupBasic(backup);
  validateBackupTripsAndProducts(backup);
  validateBackupRecipientsAndAllocations(backup);
  validateBackupQuantities(backup);

  const newData = prepareBackupStorageData(backup);

  const oldData = newData.map(([key]) => [
    key,
    localStorage.getItem(key)
  ]);

  const db = await openPhotoDB();

  try {
    // 旅行・商品・配布先・数量割当を保存
    for (const [key, value] of newData) {
      localStorage.setItem(key, value);
    }

    // 写真をトランザクションで置き換える
    await new Promise((resolve, reject) => {
      const tx = db.transaction(
        PHOTO_STORE,
        "readwrite"
      );

      tx.oncomplete = resolve;

      tx.onabort = () => reject(
        tx.error || new Error("写真の復元に失敗しました。")
      );

      try {
        const store = tx.objectStore(PHOTO_STORE);

        store.clear();

        for (const [id, blob] of restoredPhotos) {
          store.put(blob, id);
        }
      } catch (error) {
        try {
          tx.abort();
        } catch (abortError) {
          console.error(abortError);
          reject(error);
        }
      }
    });

  } catch (error) {
    // 保存失敗時は元のデータに戻す
    let rollbackFailed = false;

    for (const [key, value] of oldData) {
      try {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      } catch (rollbackError) {
        rollbackFailed = true;
        console.error(rollbackError);
      }
    }

    if (rollbackFailed) {
      throw new Error(
        "元のデータへの復旧に失敗しました。" +
        "保存済みのバックアップを保管してください。"
      );
    }

    throw error;

  } finally {
    db.close();
  }
}
// STEP 14-G 復元前の確認メッセージ
async function buildRestoreConfirmMessage(
  backup,
  restoredPhotos
) {
  let currentPhotoCount = 0;

  for (const product of products) {
    const photo = await getPhoto(product.id);

    if (photo) {
      currentPhotoCount++;
    }
  }

  const restoredRecipientCount =
    backup.backupVersion === 2
      ? backup.recipients.length
      : 0;

  const restoredAllocationCount =
    backup.backupVersion === 2
      ? backup.allocations.length
      : 0;

  let message =
    "【バックアップから復元】\n\n" +
    "現在 → 復元後\n\n" +
    "旅行：" +
    trips.length + "件 → " +
    backup.trips.length + "件\n" +
    "商品：" +
    products.length + "件 → " +
    backup.products.length + "件\n" +
    "写真：" +
    currentPhotoCount + "枚 → " +
    restoredPhotos.size + "枚\n" +
    "配布先：" +
    recipients.length + "件 → " +
    restoredRecipientCount + "件\n" +
    "数量割当：" +
    allocations.length + "件 → " +
    restoredAllocationCount + "件\n\n";

  if (backup.backupVersion === 1) {
    message +=
      "【旧形式バックアップについて】\n" +
      "このファイルには配布先・数量割当の" +
      "情報が含まれていません。\n" +
      "復元すると現在の配布先・数量割当は" +
      "すべて削除されます。\n\n";
  }

  message +=
    "【注意】\n" +
    "現在のデータはバックアップの内容で" +
    "上書きされます。\n" +
    "復元前に現在のデータをバックアップ" +
    "することをおすすめします。\n\n" +
    "復元を実行しますか？";

  return message;
}



// ========================================
// STEP 15 AIお土産紹介機能
// ========================================

function addAiSouvenirSection() {
  if (document.getElementById("aiSouvenirSection")) {
    return;
  }

  const section = document.createElement("section");
section.id = "aiSouvenirSection";
section.className = "card";
section.style.marginTop = "20px";

  section.innerHTML = `
    <h2>✨ AIお土産紹介</h2>

    <p>
      AIを活用して、旅先ならではの
      お土産を探しましょう。
    </p>


<h3>旅行先の指定方法</h3>

<div style="margin-bottom:16px;">
  <label style="display:block;margin-bottom:8px;">
    <input
      type="radio"
      name="aiDestinationMode"
      id="aiModeRegistered"
      value="registered"
      checked
    >
    登録済み旅行から選択
  </label>

  <label style="display:block;">
    <input
      type="radio"
      name="aiDestinationMode"
      id="aiModeManual"
      value="manual"
    >
    旅行先を直接入力
  </label>
</div>

<div id="aiRegisteredTripArea"
  style="margin-bottom:16px;">

  <label for="aiTripSelect">登録済み旅行</label>

  <select
    id="aiTripSelect"
    style="width:100%;">
    <option value="">旅行を選択してください</option>
  </select>

</div>

<div id="aiManualDestinationArea"
  style="margin-bottom:16px;">

  <label for="aiDestination">旅行先</label>

  <input
    id="aiDestination"
    type="text"
    placeholder="例：仙台、金沢、松山"
    style="width:100%;box-sizing:border-box;"
  >

</div>


    <h3>お土産の種類</h3>

    <div id="aiCategories"
      style="display:grid;
      grid-template-columns:repeat(2,minmax(0,1fr));
      gap:10px;margin-bottom:16px;">

      <label>
        <input type="checkbox"
          value="地元の名物・銘菓" checked>
        地元の名物・銘菓
      </label>

      <label>
        <input type="checkbox"
          value="地元限定のお土産" checked>
        地元限定のお土産
      </label>

      <label>
        <input type="checkbox"
          value="地域の特産品">
        地域の特産品
      </label>

      <label>
        <input type="checkbox"
          value="職場向け・個包装">
        職場向け・個包装
      </label>

      <label>
        <input type="checkbox"
          value="家族向け">
        家族向け
      </label>

      <label>
        <input type="checkbox"
          value="日持ちする商品">
        日持ちする商品
      </label>

      <label>
        <input type="checkbox"
          value="地酒・日本酒">
        地酒・日本酒
      </label>

      <label>
        <input type="checkbox"
          value="工芸品">
        工芸品
      </label>

    </div>

    <label for="aiBudget">
      予算（1商品あたり）
    </label>

    <select id="aiBudget"
      style="width:100%;margin-bottom:16px;">
      <option value="指定なし">指定なし</option>
      <option value="1000">1,000円以内</option>
      <option value="3000">3,000円以内</option>
      <option value="5000">5,000円以内</option>
    </select>

    <label for="aiItemCount">紹介商品数</label>

    <select id="aiItemCount"
      style="width:100%;margin-bottom:16px;">
      <option value="5">5品</option>
      <option value="10" selected>10品</option>
      <option value="20">20品</option>
    </select>

    <button
      id="aiGenerateButton"
      type="button"
      disabled
      style="width:100%;">
      ✨ AIへの依頼文を作成
    </button>

    <div id="aiPromptArea"
      style="display:none;margin-top:16px;">

      <label for="aiPromptText">
        生成されたAIへの依頼文
      </label>

      <textarea
        id="aiPromptText"
        rows="14"
        style="width:100%;
        box-sizing:border-box;
        padding:10px;
        margin-top:8px;
        font-size:14px;
        resize:vertical;"
        placeholder="ここにAIへの依頼文が表示されます。">
      </textarea>

      <p style="font-size:12px;color:#666;">
        生成された依頼文は自由に編集できます。
      </p>

      <button
        id="aiCopyButton"
        type="button"
        style="width:100%;margin-top:8px;"
        disabled>
        📋 依頼文をコピー
      </button>

      <p id="aiCopyStatus"
        role="status"
        style="font-size:12px;color:#666;margin-top:8px;">
      </p>

<button
  id="aiOpenChatGPTButton"
  type="button"
  style="width:100%;margin-top:12px;"
  disabled>
  🤖 ChatGPTを開く
</button>

<p style="font-size:12px;color:#666;margin-top:8px;">
  コピーした依頼文をChatGPTに貼り付けて送信してください。
</p>


    </div>


    <p style="font-size:12px;color:#666;">
      AI連携機能は現在開発中です。
    </p>
  `;

  const main = document.querySelector("main");

  if (main) {
    main.appendChild(section);
  }
}

document.addEventListener(
  "DOMContentLoaded",
  addAiSouvenirSection
);



// ========================================
// STEP 15 登録済み旅行の読み込み
// ========================================

function refreshAiTripOptions() {
  const select = document.getElementById("aiTripSelect");

  if (!select) {
    return;
  }

  const previousValue = select.value;

  select.replaceChildren();

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "旅行を選択してください";
  select.appendChild(placeholder);

  for (const trip of trips) {
    const option = document.createElement("option");

    option.value = String(trip.id);

    option.textContent = trip.date
      ? `${trip.name}（${trip.date}）`
      : trip.name;

    select.appendChild(option);
  }

  if (trips.some(
    trip => String(trip.id) === previousValue
  )) {
    select.value = previousValue;
  } else {
    select.value = "";
  }
}

document.addEventListener(
  "DOMContentLoaded",
  refreshAiTripOptions
);



// ========================================
// STEP 15 旅行先入力方法の切り替え
// ========================================

function updateAiDestinationMode() {
  const registeredMode =
    document.getElementById("aiModeRegistered");

  const registeredArea =
    document.getElementById("aiRegisteredTripArea");

  const manualArea =
    document.getElementById("aiManualDestinationArea");

  if (!registeredMode || !registeredArea || !manualArea) {
    return;
  }

  registeredArea.style.display =
    registeredMode.checked ? "block" : "none";

  manualArea.style.display =
    registeredMode.checked ? "none" : "block";
}

function initializeAiDestinationMode() {
  const registeredMode =
    document.getElementById("aiModeRegistered");

  const manualMode =
    document.getElementById("aiModeManual");

  if (!registeredMode || !manualMode) {
    return;
  }

  registeredMode.addEventListener(
    "change",
    updateAiDestinationMode
  );

  manualMode.addEventListener(
    "change",
    updateAiDestinationMode
  );

  if (trips.length === 0) {
    manualMode.checked = true;
  }

  updateAiDestinationMode();
}

document.addEventListener(
  "DOMContentLoaded",
  initializeAiDestinationMode
);



// ========================================
// STEP 15 旅行一覧との自動連動
// ========================================

const originalRenderTripsForAi = renderTrips;

renderTrips = function (...args) {
  const result =
    originalRenderTripsForAi.apply(this, args);

  refreshAiTripOptions();

  if (trips.length === 0) {
    const manualMode =
      document.getElementById("aiModeManual");

    if (manualMode) {
      manualMode.checked = true;
      updateAiDestinationMode();
    }
  }

  return result;
};

// ========================================
// STEP 15 AI検索条件の取得
// ========================================

function getAiSearchConditions() {

  const registeredMode =
    document.getElementById("aiModeRegistered");

  let destination = "";
  let travelDate = "";

  if (registeredMode.checked) {

    const tripId =
      document.getElementById("aiTripSelect").value;

    const trip = trips.find(
      item => String(item.id) === tripId
    );

    if (!trip) {
      alert("旅行を選択してください。");
      return null;
    }

    destination = trip.name.trim();
    travelDate = trip.date || "";

  } else {

    destination =
      document.getElementById("aiDestination")
        .value.trim();

  }

  if (!destination) {
    alert("旅行先を入力してください。");
    return null;
  }

  const categories = Array.from(
    document.querySelectorAll(
      "#aiCategories input[type='checkbox']:checked"
    )
  ).map(item => item.value);

  const budget =
    document.getElementById("aiBudget").value;

  const itemCount = Number(
    document.getElementById("aiItemCount").value
  );

  return {
    destination,
    travelDate,
    categories,
    budget,
    itemCount
  };

}

// ========================================
// STEP 15 AI依頼文の自動生成
// ========================================

function buildAiPrompt(conditions) {

  const categoryText =
    conditions.categories.length > 0
      ? conditions.categories.join("、")
      : "指定なし";

  const budgetText =
    conditions.budget === "指定なし"
      ? "指定なし"
      : "1商品あたり" +
        Number(conditions.budget)
          .toLocaleString("ja-JP") +
        "円以内";

  const lines = [
    conditions.destination +
      "のお土産を探しています。",
    "",
    "以下の条件に合う、旅先ならではの" +
      "お土産を" + conditions.itemCount +
      "品紹介してください。",
    "",
    "【旅行・検索条件】",
    "・旅行先：" + conditions.destination
  ];

  if (conditions.travelDate) {
    lines.push(
      "・旅行日：" + conditions.travelDate
    );
  }

  lines.push(
    "・お土産の種類：" + categoryText,
    "・予算：" + budgetText,
    "",
    "【紹介してほしい情報】",
    "1. 商品名",
    "2. 商品の特徴・おすすめ理由",
    "3. 参考価格",
    "4. 購入できる店舗名・所在地",
    "5. Googleマップのリンク",
    "6. 商品または店舗の公式サイトURL",
    "7. 賞味期限・日持ち（食品の場合）",
    "",
    "最新の情報をウェブで調べてください。",
    "選択した条件に合う商品を優先し、",
    "旅行日が指定されている場合は、",
    "その時期の販売状況も考慮してください。",
    "確認できない情報は推測せず、",
    "その旨を記載してください。"
  );

  return lines.join("\n");

}

// ========================================
// STEP 15 AI依頼文作成ボタンとの接続
// ========================================

function initializeAiPromptGenerator() {

  const button =
    document.getElementById("aiGenerateButton");

  const promptArea =
    document.getElementById("aiPromptArea");

  const promptText =
    document.getElementById("aiPromptText");

  if (!button || !promptArea || !promptText) {
    return;
  }

  button.addEventListener("click", function () {

    const conditions = getAiSearchConditions();

    if (!conditions) {
      return;
    }

    const prompt = buildAiPrompt(conditions);

    promptText.value = prompt;

    promptArea.style.display = "block";

  });

  button.disabled = false;

}

document.addEventListener(
  "DOMContentLoaded",
  initializeAiPromptGenerator
);

// ========================================
// STEP 15 AI依頼文のコピー処理
// ========================================

async function copyAiPrompt() {

  const promptText =
    document.getElementById("aiPromptText");

  const status =
    document.getElementById("aiCopyStatus");

  if (!promptText || !status) {
    return;
  }

  const text = promptText.value;

  status.textContent = "";

  if (!text.trim()) {

    status.style.color = "#b91c1c";
    status.textContent =
      "コピーする依頼文がありません。";

    return;

  }

  try {

    await navigator.clipboard.writeText(text);

    status.style.color = "#176b57";
    status.textContent =
      "✓ 依頼文をコピーしました。";

  } catch (error) {

    console.error("AI依頼文コピーエラー", error);

    promptText.focus();
    promptText.select();
    promptText.setSelectionRange(
      0, promptText.value.length
    );

    status.style.color = "#b91c1c";
    status.textContent =
      "自動コピーができませんでした。" +
      "依頼文を手動でコピーしてください。";

  }

}

// ========================================
// STEP 15 AI依頼文コピーボタンとの接続
// ========================================

function initializeAiCopyButton() {

  const button =
    document.getElementById("aiCopyButton");

  const status =
    document.getElementById("aiCopyStatus");

  const promptText =
    document.getElementById("aiPromptText");

  const generateButton =
    document.getElementById("aiGenerateButton");

  if (!button || !status ||
      !promptText || !generateButton) {
    return;
  }

  button.addEventListener(
    "click",
    copyAiPrompt
  );

  promptText.addEventListener(
    "input",
    function () {
      status.textContent = "";
    }
  );

  generateButton.addEventListener(
    "click",
    function () {
      status.textContent = "";
    }
  );

  button.disabled = false;

}

document.addEventListener(
  "DOMContentLoaded",
  initializeAiCopyButton
);


// ========================================
// STEP 15 ChatGPT起動処理
// ========================================

function openChatGPT() {
  window.open(
    "https://chatgpt.com/",
    "_blank",
    "noopener,noreferrer"
  );
}


// ========================================
// STEP 15 ChatGPT起動ボタンとの接続
// ========================================

function initializeAiOpenChatGPTButton() {

  const button = document.getElementById(
    "aiOpenChatGPTButton"
  );

  if (!button) {
    return;
  }

  button.addEventListener(
    "click",
    openChatGPT
  );

  button.disabled = false;

}

document.addEventListener(
  "DOMContentLoaded",
  initializeAiOpenChatGPTButton
);
