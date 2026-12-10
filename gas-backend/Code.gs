/**
 * Seed Haven BD — Google Apps Script Backend API (v1)
 *
 * Deployment:
 * 1. Create a private Google Sheet.
 * 2. Open Extensions -> Apps Script and paste this file into Code.gs.
 * 3. Set Script Properties (Project Settings -> Script Properties):
 *    - SPREADSHEET_ID: Your Google Sheet ID
 *    - GOOGLE_CLIENT_ID: Web OAuth 2.0 Client ID
 *    - OWNER_EMAIL: Primary owner Google email
 *    - CLOUDINARY_CLOUD_NAME: Your Cloudinary cloud name
 *    - CLOUDINARY_API_KEY: Your Cloudinary API key
 *    - CLOUDINARY_API_SECRET: Your Cloudinary API secret (NEVER expose in frontend)
 *    - BACKUP_FOLDER_ID: Optional Google Drive folder ID for scheduled backups
 * 4. Run initializeSeedHavenDatabase() once from the Apps Script editor.
 * 5. Deploy -> New deployment -> Web app -> Execute as: Me -> Who has access: Anyone.
 *
 * Browser Transport Note:
 * - GET uses redirect: 'follow' without custom headers (simple CORS).
 * - POST sends Content-Type: 'text/plain;charset=utf-8' with JSON string body to avoid
 *   CORS preflight OPTIONS requests, which Apps Script does not support, while still
 *   returning readable JSON responses (never opaque no-cors responses).
 */

var API_VERSION = '2.0.0';
var SCHEMA_VERSION = '2.0.0';

var ALL_ADMIN_ROLES = ['owner', 'super_admin', 'manager', 'order_manager', 'product_manager', 'content_manager', 'staff'];
var OWNER_ROLES = ['owner', 'super_admin'];
var ORDER_ROLES = ['owner', 'super_admin', 'manager', 'order_manager', 'staff'];
var PRODUCT_ROLES = ['owner', 'super_admin', 'manager', 'product_manager', 'staff'];
var CONTENT_ROLES = ['owner', 'super_admin', 'manager', 'content_manager', 'staff'];

var SHEET_SCHEMAS = {
  Products: ['id', 'sku', 'slug', 'previousSlugsJson', 'nameBn', 'nameEn', 'categoryId', 'subcategoryBn', 'subcategoryEn', 'regularPrice', 'salePrice', 'stockQty', 'reservedQty', 'lowStockThreshold', 'imagesJson', 'imagePublicIdsJson', 'descriptionBn', 'descriptionEn', 'highlightsBnJson', 'highlightsEnJson', 'packagesJson', 'seedVarietyBn', 'seedVarietyEn', 'harvestTimeBn', 'harvestTimeEn', 'growingLocationBn', 'growingLocationEn', 'seedQuantityBn', 'seedQuantityEn', 'plantingSeasonBn', 'plantingSeasonEn', 'germinationRate', 'germinationDays', 'growingInstructionsBn', 'growingInstructionsEn', 'deliveryChargeOverride', 'isFeatured', 'isBestSeller', 'isNewArrival', 'isSeasonal', 'isVisible', 'isArchived', 'seoTitle', 'seoDescription', 'createdAt', 'updatedAt', 'freeDelivery', 'infoTabsJson'],
  Categories: ['id', 'slug', 'nameBn', 'nameEn', 'descriptionBn', 'descriptionEn', 'image', 'imagePublicId', 'parentId', 'subcategoriesJson', 'sortOrder', 'isVisible', 'createdAt', 'updatedAt', 'colorTheme', 'isPopular', 'seoTitle', 'seoDescription'],
  Orders: ['id', 'orderNumber', 'idempotencyKey', 'customerId', 'customerName', 'customerPhone', 'district', 'upazila', 'addressDetail', 'deliveryZoneId', 'deliveryOptionLabel', 'paymentMethodId', 'paymentMethodName', 'transactionId', 'paymentStatus', 'status', 'subtotal', 'discountAmount', 'couponCode', 'deliveryCharge', 'grandTotal', 'customerNote', 'adminNote', 'courierName', 'courierTrackingNumber', 'courierTrackingUrl', 'isDuplicateSuspect', 'createdAt', 'updatedAt'],
  OrderItems: ['id', 'orderId', 'productId', 'sku', 'nameBn', 'nameEn', 'packageId', 'packageLabelBn', 'packageLabelEn', 'unitPrice', 'quantity', 'lineTotal', 'image'],
  Customers: ['id', 'email', 'name', 'phone', 'googleSub', 'totalOrders', 'totalSpent', 'createdAt', 'updatedAt', 'notes', 'status'],
  Addresses: ['id', 'customerId', 'label', 'recipientName', 'phone', 'district', 'upazila', 'addressDetail', 'isDefault', 'createdAt', 'updatedAt'],
  Inventory: ['productId', 'sku', 'stockQty', 'reservedQty', 'lowStockThreshold', 'updatedAt'],
  StockHistory: ['id', 'productId', 'productName', 'sku', 'delta', 'previousQty', 'newQty', 'reason', 'referenceId', 'actor', 'createdAt'],
  Coupons: ['id', 'code', 'type', 'value', 'minOrderAmount', 'maxDiscountAmount', 'usageLimit', 'usedCount', 'startDate', 'endDate', 'isActive', 'descriptionBn', 'descriptionEn', 'createdAt', 'updatedAt'],
  Promotions: ['id', 'titleBn', 'titleEn', 'subtitleBn', 'subtitleEn', 'type', 'discountType', 'discountValue', 'minOrderAmount', 'startDate', 'endDate', 'isActive', 'targetCategoryId', 'createdAt', 'updatedAt'],
  Banners: ['id', 'placement', 'titleBn', 'titleEn', 'subtitleBn', 'subtitleEn', 'ctaTextBn', 'ctaTextEn', 'ctaLink', 'image', 'imagePublicId', 'sortOrder', 'isVisible', 'createdAt', 'updatedAt', 'mobileImage', 'startDate', 'endDate'],
  Reviews: ['id', 'productId', 'orderId', 'customerName', 'customerPhoneMasked', 'rating', 'comment', 'isVerifiedPurchase', 'status', 'createdAt', 'updatedAt', 'adminReply'],
  DeliveryZones: ['id', 'nameBn', 'nameEn', 'districtsJson', 'charge', 'estimatedDaysBn', 'estimatedDaysEn', 'freeDeliveryMinOrder', 'isActive', 'createdAt', 'updatedAt'],
  PaymentMethods: ['id', 'code', 'nameBn', 'nameEn', 'accountNumber', 'accountType', 'instructionsBn', 'instructionsEn', 'requiresTransactionId', 'isEnabled', 'sortOrder', 'icon'],
  Settings: ['key', 'value', 'updatedAt'],
  HomepageSections: ['id', 'key', 'titleBn', 'titleEn', 'sortOrder', 'isVisible', 'subtitleBn', 'subtitleEn', 'bgColor', 'textColor', 'cardLimit', 'showViewAll'],
  Policies: ['id', 'slug', 'titleBn', 'titleEn', 'contentBn', 'contentEn', 'updatedAt'],
  FAQs: ['id', 'questionBn', 'questionEn', 'answerBn', 'answerEn', 'sortOrder', 'isVisible'],
  AdminUsers: ['id', 'email', 'name', 'role', 'isActive', 'lastLoginAt'],
  AuditLogs: ['id', 'actorEmail', 'action', 'entityType', 'entityId', 'summary', 'createdAt'],
  OrderHistory: ['id', 'orderId', 'previousStatus', 'newStatus', 'note', 'actor', 'createdAt'],
  SupportMessages: ['id', 'name', 'phone', 'email', 'subject', 'message', 'status', 'createdAt']
};

function getConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: props.getProperty('SPREADSHEET_ID') || '',
    googleClientId: props.getProperty('GOOGLE_CLIENT_ID') || '',
    ownerEmail: (props.getProperty('OWNER_EMAIL') || '').toLowerCase(),
    cloudinaryCloudName: props.getProperty('CLOUDINARY_CLOUD_NAME') || '',
    cloudinaryApiKey: props.getProperty('CLOUDINARY_API_KEY') || '',
    cloudinaryApiSecret: props.getProperty('CLOUDINARY_API_SECRET') || '',
    backupFolderId: props.getProperty('BACKUP_FOLDER_ID') || ''
  };
}

function getSpreadsheet_() {
  var cfg = getConfig_();
  if (cfg.spreadsheetId) {
    return SpreadsheetApp.openById(cfg.spreadsheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function initializeSeedHavenDatabase() {
  var ss = getSpreadsheet_();
  var now = new Date().toISOString();
  Object.keys(SHEET_SCHEMAS).forEach(function (tabName) {
    var sheet = ss.getSheetByName(tabName);
    var headers = SHEET_SCHEMAS[tabName];
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    } else {
      var existingHeaders = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
      var missingHeaders = headers.filter(function (h) {
        return existingHeaders.indexOf(h) === -1;
      });
      if (missingHeaders.length > 0) {
        var startCol = existingHeaders.length + 1;
        sheet.getRange(1, startCol, 1, missingHeaders.length).setValues([missingHeaders]);
      }
    }
  });

  // Ensure schemaVersion is recorded
  var settingsSheet = ss.getSheetByName('Settings');
  var existing = readSheetRows_(settingsSheet);
  var hasVersion = existing.some(function (r) { return r.key === 'schemaVersion'; });
  if (!hasVersion) {
    settingsSheet.appendRow(['schemaVersion', SCHEMA_VERSION, now]);
  }
  var cfg = getConfig_();
  if (cfg.ownerEmail) {
    var adminSheet = ss.getSheetByName('AdminUsers');
    var admins = readSheetRows_(adminSheet);
    var exists = admins.some(function (a) { return String(a.email).toLowerCase() === cfg.ownerEmail; });
    if (!exists) {
      adminSheet.appendRow(['adm_' + Utilities.getUuid().slice(0, 8), cfg.ownerEmail, 'Owner', 'owner', true, now]);
    }
  }
  return { ok: true, schemaVersion: SCHEMA_VERSION };
}

function jsonResponse_(ok, data, errorCode, errorMessage) {
  var payload = {
    ok: ok,
    version: API_VERSION,
    timestamp: new Date().toISOString()
  };
  if (ok) {
    payload.data = data;
  } else {
    payload.error = {
      code: errorCode || 'ERROR',
      message: errorMessage || 'Request failed'
    };
  }
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    var action = params.action || 'health';
    if (action === 'health') {
      return jsonResponse_(true, { status: 'healthy', schemaVersion: SCHEMA_VERSION });
    }
    if (action === 'publicBootstrap') {
      return jsonResponse_(true, getPublicBootstrap_());
    }
    if (action === 'trackOrder') {
      return jsonResponse_(true, trackOrderPublic_(params.orderNumber, params.phone));
    }
    if (action === 'customerOrders') {
      var customerAuth = verifyGoogleIdToken_(params.idToken);
      if (!customerAuth) return jsonResponse_(false, null, 'UNAUTHORIZED', 'Valid Google sign-in required');
      return jsonResponse_(true, getCustomerOrders_(customerAuth.email, params.phone));
    }
    if (action === 'adminBootstrap') {
      var admin = requireAdmin_(params.idToken, ALL_ADMIN_ROLES);
      return jsonResponse_(true, getAdminBootstrap_(admin));
    }
    return jsonResponse_(false, null, 'UNKNOWN_ACTION', 'Unsupported action');
  } catch (err) {
    return jsonResponse_(false, null, 'SERVER_ERROR', safeErrorMessage_(err));
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';
    var payload = body.payload || {};
    var idToken = body.idToken || '';

    // Public mutations with rate limiting
    if (action === 'createOrder') {
      enforceRateLimit_('order_' + normalizePhone_(payload.customerPhone || ''), 5, 300);
      return jsonResponse_(true, createOrderAtomic_(payload));
    }
    if (action === 'submitContact') {
      enforceRateLimit_('contact_' + normalizePhone_(payload.phone || ''), 3, 600);
      return jsonResponse_(true, createSupportMessage_(payload));
    }
    if (action === 'submitReview') {
      return jsonResponse_(true, createVerifiedReview_(payload));
    }

    // Authenticated Admin endpoints & mutations with server-side RBAC
    var admin = requireAdmin_(idToken, ALL_ADMIN_ROLES);

    if (action === 'adminBootstrap') {
      return jsonResponse_(true, getAdminBootstrap_(admin));
    }
    if (action === 'upsertProduct') {
      requireAdmin_(idToken, PRODUCT_ROLES);
      return jsonResponse_(true, upsertRecord_('Products', payload, admin, 'PRODUCT_UPSERT'));
    }
    if (action === 'deleteProduct') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, deleteRecordById_('Products', payload.id, admin, 'PRODUCT_DELETE'));
    }
    if (action === 'adjustStock') {
      requireAdmin_(idToken, PRODUCT_ROLES);
      return jsonResponse_(true, adjustStockAtomic_(payload, admin));
    }
    if (action === 'updateOrder') {
      requireAdmin_(idToken, ORDER_ROLES);
      return jsonResponse_(true, updateOrderAtomic_(payload, admin));
    }
    if (action === 'bulkUpdateOrders') {
      requireAdmin_(idToken, ORDER_ROLES);
      var ids = Array.isArray(payload.ids) ? payload.ids : [];
      var results = ids.map(function (oid) {
        return updateOrderAtomic_({ id: oid, status: payload.status, statusNote: payload.statusNote || 'Bulk update' }, admin);
      });
      return jsonResponse_(true, { updatedCount: results.length });
    }
    if (action === 'upsertCategory') {
      requireAdmin_(idToken, PRODUCT_ROLES);
      return jsonResponse_(true, upsertRecord_('Categories', payload, admin, 'CATEGORY_UPSERT'));
    }
    if (action === 'deleteCategory') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      var linkedProducts = readSheetRows_(getSpreadsheet_().getSheetByName('Products')).filter(function (p) {
        return String(p.categoryId) === String(payload.id) && String(p.isArchived) !== 'true';
      });
      if (linkedProducts.length > 0) {
        throw new Error('VALIDATION_CATEGORY_IN_USE: Cannot delete category while ' + linkedProducts.length + ' products belong to it.');
      }
      return jsonResponse_(true, deleteRecordById_('Categories', payload.id, admin, 'CATEGORY_DELETE'));
    }
    if (action === 'upsertCustomer') {
      requireAdmin_(idToken, ORDER_ROLES);
      return jsonResponse_(true, upsertRecord_('Customers', payload, admin, 'CUSTOMER_UPSERT'));
    }
    if (action === 'upsertCoupon') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, upsertRecord_('Coupons', payload, admin, 'COUPON_UPSERT'));
    }
    if (action === 'deleteCoupon') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, deleteRecordById_('Coupons', payload.id, admin, 'COUPON_DELETE'));
    }
    if (action === 'upsertPromotion') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, upsertRecord_('Promotions', payload, admin, 'PROMOTION_UPSERT'));
    }
    if (action === 'deletePromotion') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, deleteRecordById_('Promotions', payload.id, admin, 'PROMOTION_DELETE'));
    }
    if (action === 'upsertBanner') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, upsertRecord_('Banners', payload, admin, 'BANNER_UPSERT'));
    }
    if (action === 'deleteBanner') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, deleteRecordById_('Banners', payload.id, admin, 'BANNER_DELETE'));
    }
    if (action === 'upsertZone') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, upsertRecord_('DeliveryZones', payload, admin, 'ZONE_UPSERT'));
    }
    if (action === 'upsertPaymentMethod') {
      requireAdmin_(idToken, OWNER_ROLES);
      return jsonResponse_(true, upsertRecord_('PaymentMethods', payload, admin, 'PAYMENT_METHOD_UPSERT'));
    }
    if (action === 'upsertSection') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, upsertRecord_('HomepageSections', payload, admin, 'SECTION_UPSERT'));
    }
    if (action === 'upsertPolicy') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager', 'content_manager']));
      return jsonResponse_(true, upsertRecord_('Policies', payload, admin, 'POLICY_UPSERT'));
    }
    if (action === 'upsertFaq') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, upsertRecord_('FAQs', payload, admin, 'FAQ_UPSERT'));
    }
    if (action === 'deleteFaq') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager', 'content_manager']));
      return jsonResponse_(true, deleteRecordById_('FAQs', payload.id, admin, 'FAQ_DELETE'));
    }
    if (action === 'updateReview') {
      requireAdmin_(idToken, CONTENT_ROLES);
      return jsonResponse_(true, updateReviewStatus_(payload, admin));
    }
    if (action === 'deleteReview') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager']));
      return jsonResponse_(true, deleteRecordById_('Reviews', payload.id, admin, 'REVIEW_DELETE'));
    }
    if (action === 'updateSupportMessage') {
      requireAdmin_(idToken, ORDER_ROLES);
      return jsonResponse_(true, updateSupportMessageStatus_(payload, admin));
    }
    if (action === 'upsertAdminUser') {
      requireAdmin_(idToken, OWNER_ROLES);
      return jsonResponse_(true, upsertRecord_('AdminUsers', payload, admin, 'ADMIN_USER_UPSERT'));
    }
    if (action === 'deleteAdminUser') {
      requireAdmin_(idToken, OWNER_ROLES);
      return jsonResponse_(true, deleteRecordById_('AdminUsers', payload.id, admin, 'ADMIN_USER_DELETE'));
    }
    if (action === 'saveSettings') {
      requireAdmin_(idToken, OWNER_ROLES.concat(['manager', 'content_manager']));
      return jsonResponse_(true, saveSettings_(payload, admin));
    }
    if (action === 'syncSnapshotToSheet') {
      requireAdmin_(idToken, OWNER_ROLES);
      return jsonResponse_(true, syncSnapshotToSheet_(payload, admin));
    }
    if (action === 'getCloudinarySignature') {
      return jsonResponse_(true, generateCloudinarySignature_(payload));
    }
    if (action === 'runBackup') {
      requireAdmin_(idToken, OWNER_ROLES);
      return jsonResponse_(true, createDriveBackup_(admin));
    }

    return jsonResponse_(false, null, 'UNKNOWN_ACTION', 'Unsupported POST action');
  } catch (err) {
    return jsonResponse_(false, null, 'REQUEST_FAILED', safeErrorMessage_(err));
  }
}

// ============================================================================
// Security & Authentication
// ============================================================================

function verifyGoogleIdToken_(idToken) {
  if (!idToken) return null;
  var cfg = getConfig_();
  var res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), {
    muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) return null;
  var info = JSON.parse(res.getContentText());
  if (!cfg.googleClientId || info.aud !== cfg.googleClientId) return null;
  if (String(info.email_verified) !== 'true') return null;
  if (Number(info.exp) * 1000 < Date.now()) return null;
  return {
    email: String(info.email || '').toLowerCase(),
    name: String(info.name || info.email || ''),
    sub: String(info.sub || '')
  };
}

function requireAdmin_(idToken, allowedRoles) {
  var identity = verifyGoogleIdToken_(idToken);
  if (!identity) {
    throw new Error('AUTH_INVALID: Valid Google Sign-In required');
  }
  var cfg = getConfig_();
  var ss = getSpreadsheet_();
  var admins = readSheetRows_(ss.getSheetByName('AdminUsers'));
  var match = admins.filter(function (a) {
    return String(a.email).toLowerCase() === identity.email && String(a.isActive) !== 'false';
  })[0];

  if (!match && cfg.ownerEmail && identity.email === cfg.ownerEmail) {
    match = { email: identity.email, name: identity.name, role: 'owner' };
  }
  if (!match) {
    throw new Error('FORBIDDEN: Email is not in admin allowlist');
  }
  if (allowedRoles && allowedRoles.indexOf(match.role) === -1) {
    throw new Error('FORBIDDEN: Insufficient role permissions');
  }
  return { email: identity.email, name: match.name || identity.name, role: match.role };
}

function sanitizeCell_(val) {
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  var str = String(val === undefined || val === null ? '' : val).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function normalizePhone_(raw) {
  var s = String(raw || '').replace(/[\s\-()]/g, '');
  if (s.indexOf('+880') === 0) s = '0' + s.slice(4);
  else if (s.indexOf('880') === 0) s = '0' + s.slice(3);
  return s;
}

function enforceRateLimit_(key, maxCalls, windowSeconds) {
  if (!key) return;
  var cache = CacheService.getScriptCache();
  var count = Number(cache.get(key) || '0');
  if (count >= maxCalls) {
    throw new Error('RATE_LIMITED: Too many requests, please try again shortly.');
  }
  cache.put(key, String(count + 1), windowSeconds);
}

function safeErrorMessage_(err) {
  var msg = err && err.message ? String(err.message) : 'Unexpected server error';
  if (
    msg.indexOf('AUTH_') === 0 ||
    msg.indexOf('FORBIDDEN') === 0 ||
    msg.indexOf('RATE_') === 0 ||
    msg.indexOf('VALIDATION_') === 0 ||
    msg.indexOf('STOCK_') === 0 ||
    msg.indexOf('NOT_FOUND') === 0
  ) {
    return msg;
  }
  return 'Operation could not be completed. Please try again.';
}

// ============================================================================
// Batch Sheet Helpers
// ============================================================================

function readSheetRows_(sheet) {
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = { _rowIndex: i + 1 };
    var hasData = false;
    for (var c = 0; c < headers.length; c++) {
      var val = values[i][c];
      if (val !== '' && val !== null) hasData = true;
      obj[headers[c]] = val;
    }
    if (hasData) rows.push(obj);
  }
  return rows;
}

function stripInternalFields_(obj) {
  var copy = {};
  Object.keys(obj || {}).forEach(function (k) {
    if (k !== '_rowIndex') copy[k] = obj[k];
  });
  return copy;
}

function prepareSchemaObject_(sheetName, obj) {
  var copy = stripInternalFields_(obj);
  if (sheetName === 'Products') {
    if (Array.isArray(copy.previousSlugs) && !copy.previousSlugsJson) {
      copy.previousSlugsJson = JSON.stringify(copy.previousSlugs);
    }
    if (Array.isArray(copy.images) && !copy.imagesJson) {
      copy.imagesJson = JSON.stringify(copy.images);
    }
    if (Array.isArray(copy.imagePublicIds) && !copy.imagePublicIdsJson) {
      copy.imagePublicIdsJson = JSON.stringify(copy.imagePublicIds);
    }
    if (Array.isArray(copy.highlightsBn) && !copy.highlightsBnJson) {
      copy.highlightsBnJson = JSON.stringify(copy.highlightsBn);
    }
    if (Array.isArray(copy.highlightsEn) && !copy.highlightsEnJson) {
      copy.highlightsEnJson = JSON.stringify(copy.highlightsEn);
    }
    if (Array.isArray(copy.packages) && !copy.packagesJson) {
      copy.packagesJson = JSON.stringify(copy.packages);
    }
    if (copy.infoTabs && typeof copy.infoTabs === 'object' && !copy.infoTabsJson) {
      copy.infoTabsJson = JSON.stringify(copy.infoTabs);
    }
  } else if (sheetName === 'Categories') {
    if (Array.isArray(copy.subcategories) && !copy.subcategoriesJson) {
      copy.subcategoriesJson = JSON.stringify(copy.subcategories);
    }
    if (copy.colorKey && !copy.colorTheme) {
      copy.colorTheme = copy.colorKey;
    }
  } else if (sheetName === 'DeliveryZones') {
    if (Array.isArray(copy.districts) && !copy.districtsJson) {
      copy.districtsJson = JSON.stringify(copy.districts);
    }
  }
  return copy;
}

function appendRowBySchema_(sheetName, obj) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var prepared = prepareSchemaObject_(sheetName, obj);
  var row = headers.map(function (h) {
    return sanitizeCell_(prepared[h]);
  });
  sheet.appendRow(row);
}

function updateRowById_(sheetName, idField, idValue, updaterFn) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var rows = readSheetRows_(sheet);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][idField]) === String(idValue)) {
      var updated = prepareSchemaObject_(sheetName, updaterFn(rows[i]));
      var rowValues = headers.map(function (h) { return sanitizeCell_(updated[h]); });
      sheet.getRange(rows[i]._rowIndex, 1, 1, headers.length).setValues([rowValues]);
      return updated;
    }
  }
  return null;
}

function replaceSheetRows_(sheetName, records) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  if (!sheet || !headers) return;
  sheet.clearContents();
  var matrix = [headers];
  (records || []).forEach(function (rec) {
    var prepared = prepareSchemaObject_(sheetName, rec);
    matrix.push(headers.map(function (h) { return sanitizeCell_(prepared[h]); }));
  });
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  sheet.setFrozenRows(1);
}

function readPublicSettingsMap_(ss) {
  var settingsRows = readSheetRows_(ss.getSheetByName('Settings'));
  var settings = {};
  settingsRows.forEach(function (r) {
    var k = String(r.key || '');
    if (k && !/secret|token|password|private|apiKey/i.test(k)) {
      settings[k] = r.value;
    }
  });
  return settings;
}

function attachOrderItems_(orders, orderItems) {
  var byOrderId = {};
  (orderItems || []).forEach(function (oi) {
    var cleanItem = stripInternalFields_(oi);
    var oid = String(cleanItem.orderId || '');
    if (!byOrderId[oid]) byOrderId[oid] = [];
    byOrderId[oid].push(cleanItem);
  });
  return (orders || []).map(function (ord) {
    var cleanOrder = stripInternalFields_(ord);
    cleanOrder.items = byOrderId[String(cleanOrder.id || '')] || [];
    return cleanOrder;
  });
}

// ============================================================================
// Core Business Services
// ============================================================================

function getPublicBootstrap_() {
  var ss = getSpreadsheet_();
  var products = readSheetRows_(ss.getSheetByName('Products'))
    .filter(function (p) {
      return String(p.isVisible) !== 'false' && String(p.isArchived) !== 'true';
    })
    .map(stripInternalFields_);
  var categories = readSheetRows_(ss.getSheetByName('Categories'))
    .filter(function (c) { return String(c.isVisible) !== 'false'; })
    .map(stripInternalFields_);
  var banners = readSheetRows_(ss.getSheetByName('Banners'))
    .filter(function (b) { return String(b.isVisible) !== 'false'; })
    .map(stripInternalFields_);
  var zones = readSheetRows_(ss.getSheetByName('DeliveryZones'))
    .filter(function (z) { return String(z.isActive) !== 'false'; })
    .map(stripInternalFields_);
  var paymentMethods = readSheetRows_(ss.getSheetByName('PaymentMethods'))
    .filter(function (pm) { return String(pm.isEnabled) !== 'false'; })
    .map(stripInternalFields_);
  var sections = readSheetRows_(ss.getSheetByName('HomepageSections')).map(stripInternalFields_);
  var faqs = readSheetRows_(ss.getSheetByName('FAQs'))
    .filter(function (f) { return String(f.isVisible) !== 'false'; })
    .map(stripInternalFields_);
  var policies = readSheetRows_(ss.getSheetByName('Policies')).map(stripInternalFields_);
  var reviews = readSheetRows_(ss.getSheetByName('Reviews'))
    .filter(function (r) { return r.status === 'Approved'; })
    .map(stripInternalFields_);
  var coupons = readSheetRows_(ss.getSheetByName('Coupons'))
    .filter(function (c) { return String(c.isActive) !== 'false'; })
    .map(stripInternalFields_);
  var promotions = readSheetRows_(ss.getSheetByName('Promotions'))
    .filter(function (p) { return String(p.isActive) !== 'false'; })
    .map(stripInternalFields_);

  return {
    products: products,
    categories: categories,
    banners: banners,
    deliveryZones: zones,
    paymentMethods: paymentMethods,
    homepageSections: sections,
    faqs: faqs,
    policies: policies,
    reviews: reviews,
    coupons: coupons,
    promotions: promotions,
    settings: readPublicSettingsMap_(ss)
  };
}

function getAdminBootstrap_(admin) {
  var ss = getSpreadsheet_();
  var rawOrders = readSheetRows_(ss.getSheetByName('Orders'));
  var rawOrderItems = readSheetRows_(ss.getSheetByName('OrderItems'));
  var ordersWithItems = attachOrderItems_(rawOrders, rawOrderItems);

  return {
    admin: admin,
    products: readSheetRows_(ss.getSheetByName('Products')).map(stripInternalFields_),
    categories: readSheetRows_(ss.getSheetByName('Categories')).map(stripInternalFields_),
    orders: ordersWithItems,
    orderItems: rawOrderItems.map(stripInternalFields_),
    customers: readSheetRows_(ss.getSheetByName('Customers')).map(stripInternalFields_),
    stockHistory: readSheetRows_(ss.getSheetByName('StockHistory')).map(stripInternalFields_),
    coupons: readSheetRows_(ss.getSheetByName('Coupons')).map(stripInternalFields_),
    promotions: readSheetRows_(ss.getSheetByName('Promotions')).map(stripInternalFields_),
    banners: readSheetRows_(ss.getSheetByName('Banners')).map(stripInternalFields_),
    reviews: readSheetRows_(ss.getSheetByName('Reviews')).map(stripInternalFields_),
    deliveryZones: readSheetRows_(ss.getSheetByName('DeliveryZones')).map(stripInternalFields_),
    paymentMethods: readSheetRows_(ss.getSheetByName('PaymentMethods')).map(stripInternalFields_),
    homepageSections: readSheetRows_(ss.getSheetByName('HomepageSections')).map(stripInternalFields_),
    policies: readSheetRows_(ss.getSheetByName('Policies')).map(stripInternalFields_),
    faqs: readSheetRows_(ss.getSheetByName('FAQs')).map(stripInternalFields_),
    adminUsers: readSheetRows_(ss.getSheetByName('AdminUsers')).map(stripInternalFields_),
    auditLogs: readSheetRows_(ss.getSheetByName('AuditLogs')).map(stripInternalFields_),
    orderHistory: readSheetRows_(ss.getSheetByName('OrderHistory')).map(stripInternalFields_),
    supportMessages: readSheetRows_(ss.getSheetByName('SupportMessages')).map(stripInternalFields_),
    settings: readPublicSettingsMap_(ss)
  };
}

function parseFirstImage_(prod) {
  if (Array.isArray(prod.images) && prod.images.length) return String(prod.images[0]);
  if (prod.imagesJson) {
    try {
      var arr = JSON.parse(String(prod.imagesJson));
      if (Array.isArray(arr) && arr.length) return String(arr[0]);
    } catch (err) {
      // ignore malformed JSON
    }
  }
  return '';
}

function createOrderAtomic_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var phone = normalizePhone_(payload.customerPhone);
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      throw new Error('VALIDATION_PHONE: Valid 11-digit Bangladesh mobile number required');
    }
    if (!payload.customerName || !payload.district || !payload.upazila || !payload.addressDetail) {
      throw new Error('VALIDATION_ADDRESS: Complete delivery details are required');
    }
    if (!payload.items || !payload.items.length) {
      throw new Error('VALIDATION_ITEMS: Cart cannot be empty');
    }

    var ss = getSpreadsheet_();
    var ordersSheet = ss.getSheetByName('Orders');
    var existingOrders = readSheetRows_(ordersSheet);

    // Idempotency check
    if (payload.idempotencyKey) {
      var existing = existingOrders.filter(function (o) {
        return o.idempotencyKey === payload.idempotencyKey;
      })[0];
      if (existing) {
        var existingItems = readSheetRows_(ss.getSheetByName('OrderItems')).filter(function (oi) {
          return oi.orderId === existing.id;
        });
        return attachOrderItems_([existing], existingItems)[0];
      }
    }

    // Recalculate prices and verify stock strictly on backend
    var productsSheet = ss.getSheetByName('Products');
    var products = readSheetRows_(productsSheet);
    var subtotal = 0;
    var orderItems = [];
    var stockUpdates = [];
    var hasItemFreeDelivery = false;
    var productOverrideCharge = null;

    payload.items.forEach(function (reqItem) {
      var qty = Number(reqItem.quantity);
      if (!qty || qty <= 0) throw new Error('VALIDATION_QTY: Invalid item quantity');
      var prod = products.filter(function (p) { return p.id === reqItem.productId; })[0];
      if (!prod || String(prod.isArchived) === 'true' || String(prod.isVisible) === 'false') {
        throw new Error('VALIDATION_PRODUCT: Product unavailable');
      }
      var available = Number(prod.stockQty);
      if (available < qty) {
        throw new Error('STOCK_INSUFFICIENT: Insufficient stock for ' + prod.nameEn);
      }
      if (String(prod.freeDelivery) === 'true') {
        hasItemFreeDelivery = true;
      }
      if (prod.deliveryChargeOverride !== '' && prod.deliveryChargeOverride !== null && prod.deliveryChargeOverride !== undefined) {
        var overrideVal = Number(prod.deliveryChargeOverride);
        if (!isNaN(overrideVal) && overrideVal >= 0) {
          productOverrideCharge = productOverrideCharge === null ? overrideVal : Math.min(productOverrideCharge, overrideVal);
        }
      }
      var salePrice = Number(prod.salePrice);
      var regPrice = Number(prod.regularPrice);
      var unitPrice = (salePrice > 0 && salePrice < regPrice) ? salePrice : regPrice;
      var packCount = 1;
      var pkgId = '';
      var pkgLabelBn = '';
      var pkgLabelEn = '';
      if (reqItem.packageId && prod.packagesJson) {
        try {
          var pkgs = JSON.parse(String(prod.packagesJson));
          if (Array.isArray(pkgs)) {
            var matchedPkg = pkgs.filter(function (pk) { return pk && pk.id === reqItem.packageId && Number(pk.price) > 0; })[0];
            if (matchedPkg) {
              unitPrice = Number(matchedPkg.price);
              packCount = Math.max(1, Number(matchedPkg.packCount || 1));
              pkgId = String(matchedPkg.id);
              pkgLabelBn = String(matchedPkg.labelBn || matchedPkg.labelEn || '');
              pkgLabelEn = String(matchedPkg.labelEn || matchedPkg.labelBn || '');
              if (matchedPkg.freeDelivery === true || String(matchedPkg.freeDelivery) === 'true') {
                hasItemFreeDelivery = true;
              }
            }
          }
        } catch (err) {
          // ignore malformed packagesJson
        }
      }
      var deductQty = qty * packCount;
      if (available < deductQty) {
        throw new Error('STOCK_INSUFFICIENT: Insufficient stock for ' + prod.nameEn);
      }
      var lineTotal = unitPrice * qty;
      subtotal += lineTotal;

      orderItems.push({
        id: 'oi_' + Utilities.getUuid().slice(0, 10),
        productId: prod.id,
        sku: prod.sku,
        nameBn: prod.nameBn,
        nameEn: prod.nameEn,
        packageId: pkgId,
        packageLabelBn: pkgLabelBn,
        packageLabelEn: pkgLabelEn,
        unitPrice: unitPrice,
        quantity: qty,
        lineTotal: lineTotal,
        image: parseFirstImage_(prod)
      });

      stockUpdates.push({ prod: prod, newQty: available - deductQty, delta: -deductQty });
    });

    // Parse authoritative master storefront config from Settings
    var publicSettings = readPublicSettingsMap_(ss);
    var checkoutCfg = {
      couponSystemEnabled: false,
      deliveryServiceEnabled: true,
      nationwideDeliveryCharge: 60,
      freeDeliveryEnabled: true,
      nationwideDeliveryLabelBn: 'সারা বাংলাদেশ'
    };
    if (publicSettings.storefrontConfigJson) {
      try {
        var parsedMaster = JSON.parse(String(publicSettings.storefrontConfigJson));
        if (parsedMaster && parsedMaster.checkout) {
          if (typeof parsedMaster.checkout.couponSystemEnabled === 'boolean') {
            checkoutCfg.couponSystemEnabled = parsedMaster.checkout.couponSystemEnabled;
          }
          if (typeof parsedMaster.checkout.deliveryServiceEnabled === 'boolean') {
            checkoutCfg.deliveryServiceEnabled = parsedMaster.checkout.deliveryServiceEnabled;
          }
          if (typeof parsedMaster.checkout.freeDeliveryEnabled === 'boolean') {
            checkoutCfg.freeDeliveryEnabled = parsedMaster.checkout.freeDeliveryEnabled;
          }
          if (typeof parsedMaster.checkout.nationwideDeliveryCharge === 'number' && parsedMaster.checkout.nationwideDeliveryCharge >= 0) {
            checkoutCfg.nationwideDeliveryCharge = parsedMaster.checkout.nationwideDeliveryCharge;
          }
          if (parsedMaster.checkout.nationwideDeliveryLabelBn) {
            checkoutCfg.nationwideDeliveryLabelBn = String(parsedMaster.checkout.nationwideDeliveryLabelBn);
          }
        }
      } catch (cfgErr) {
        // fallback to defaults
      }
    }

    // Server-side coupon verification (strictly ignored when couponSystemEnabled is false)
    var discountAmount = 0;
    var grantsFreeDelivery = false;
    var appliedCoupon = '';
    var matchedCouponRow = null;
    if (checkoutCfg.couponSystemEnabled && payload.couponCode) {
      var coupons = readSheetRows_(ss.getSheetByName('Coupons'));
      var code = String(payload.couponCode).trim().toUpperCase();
      var coupon = coupons.filter(function (c) {
        return String(c.code).toUpperCase() === code && String(c.isActive) !== 'false';
      })[0];
      var usageLimit = Number((coupon && coupon.usageLimit) || 0);
      var usedCount = Number((coupon && coupon.usedCount) || 0);
      var underLimit = usageLimit <= 0 || usedCount < usageLimit;
      var nowMs = Date.now();
      var startOk = !coupon || !coupon.startDate || isNaN(Date.parse(coupon.startDate)) || nowMs >= Date.parse(coupon.startDate);
      var endOk = !coupon || !coupon.endDate || isNaN(Date.parse(coupon.endDate)) || nowMs <= Date.parse(coupon.endDate);
      if (coupon && underLimit && startOk && endOk && subtotal >= Number(coupon.minOrderAmount || 0)) {
        appliedCoupon = coupon.code;
        matchedCouponRow = coupon;
        if (coupon.type === 'free_delivery') {
          grantsFreeDelivery = true;
        } else if (coupon.type === 'percentage') {
          discountAmount = Math.round((subtotal * Number(coupon.value)) / 100);
        } else {
          discountAmount = Math.round(Number(coupon.value));
        }
        if (Number(coupon.maxDiscountAmount) > 0) {
          discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountAmount));
        }
        discountAmount = Math.min(discountAmount, subtotal);
      }
    }

    var zones = readSheetRows_(ss.getSheetByName('DeliveryZones'));
    var zone = zones.filter(function (z) { return z.id === payload.deliveryZoneId; })[0] || zones[0];
    var globalFreeThreshold = Number(publicSettings.freeDeliveryThreshold || 0);
    var thresholdFree = checkoutCfg.freeDeliveryEnabled && globalFreeThreshold > 0 && subtotal >= globalFreeThreshold;
    var baseDeliveryCharge = productOverrideCharge !== null ? productOverrideCharge : Number(checkoutCfg.nationwideDeliveryCharge);
    var isFreeDelivery = !checkoutCfg.deliveryServiceEnabled || thresholdFree || (checkoutCfg.freeDeliveryEnabled && (hasItemFreeDelivery || grantsFreeDelivery));
    var deliveryCharge = isFreeDelivery ? 0 : baseDeliveryCharge;
    var grandTotal = Math.max(0, subtotal - discountAmount + deliveryCharge);

    var paymentMethods = readSheetRows_(ss.getSheetByName('PaymentMethods'));
    var enabledMethods = paymentMethods.filter(function (m) { return String(m.isEnabled) !== 'false'; });
    if (enabledMethods.length === 0) {
      throw new Error('VALIDATION_PAYMENT: No active payment method configured');
    }
    var pm = enabledMethods.filter(function (m) { return m.id === payload.paymentMethodId; })[0];
    if (!pm) throw new Error('VALIDATION_PAYMENT: Selected payment method unavailable');
    if (String(pm.requiresTransactionId) === 'true' && !payload.transactionId) {
      throw new Error('VALIDATION_TXID: Transaction ID required for manual payment');
    }

    var now = new Date().toISOString();
    var orderId = 'ord_' + Utilities.getUuid().slice(0, 10);
    var orderNumber = 'SHBD-' + Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);

    // Duplicate suspect check (same phone + grandTotal within 15 minutes)
    var fifteenMinsAgo = Date.now() - 15 * 60 * 1000;
    var isDuplicateSuspect = existingOrders.some(function (o) {
      return normalizePhone_(o.customerPhone) === phone &&
        Number(o.grandTotal) === grandTotal &&
        Date.parse(o.createdAt) >= fifteenMinsAgo;
    });

    // Manual payments are NEVER auto-verified
    var paymentStatus = pm.code === 'cod' ? 'Unverified' : 'PendingVerification';

    var orderRecord = {
      id: orderId,
      orderNumber: orderNumber,
      idempotencyKey: payload.idempotencyKey || orderId,
      customerId: payload.customerId || '',
      customerName: payload.customerName,
      customerPhone: phone,
      district: payload.district,
      upazila: payload.upazila,
      addressDetail: payload.addressDetail,
      deliveryZoneId: zone ? zone.id : '',
      deliveryOptionLabel: zone ? (zone.nameBn || zone.nameEn) : 'Standard Delivery',
      paymentMethodId: pm.id,
      paymentMethodName: pm.nameBn || pm.nameEn,
      transactionId: payload.transactionId || '',
      paymentStatus: paymentStatus,
      status: 'Pending',
      subtotal: subtotal,
      discountAmount: discountAmount,
      couponCode: appliedCoupon,
      deliveryCharge: deliveryCharge,
      grandTotal: grandTotal,
      customerNote: payload.customerNote || '',
      adminNote: '',
      courierName: '',
      courierTrackingNumber: '',
      courierTrackingUrl: '',
      isDuplicateSuspect: isDuplicateSuspect,
      createdAt: now,
      updatedAt: now
    };

    appendRowBySchema_('Orders', orderRecord);
    orderItems.forEach(function (oi) {
      oi.orderId = orderId;
      appendRowBySchema_('OrderItems', oi);
    });

    // Increment coupon usage count if applied
    if (matchedCouponRow) {
      updateRowById_('Coupons', 'id', matchedCouponRow.id, function (cRow) {
        cRow.usedCount = Number(cRow.usedCount || 0) + 1;
        cRow.updatedAt = now;
        return cRow;
      });
    }

    // Deduct stock atomically
    stockUpdates.forEach(function (su) {
      updateRowById_('Products', 'id', su.prod.id, function (row) {
        row.stockQty = su.newQty;
        row.updatedAt = now;
        return row;
      });
      appendRowBySchema_('StockHistory', {
        id: 'stk_' + Utilities.getUuid().slice(0, 8),
        productId: su.prod.id,
        productName: su.prod.nameBn || su.prod.nameEn,
        sku: su.prod.sku,
        delta: su.delta,
        previousQty: Number(su.prod.stockQty),
        newQty: su.newQty,
        reason: 'OrderPlaced',
        referenceId: orderNumber,
        actor: 'customer',
        createdAt: now
      });
    });

    // Upsert Customer record
    var customers = readSheetRows_(ss.getSheetByName('Customers'));
    var existingCustomer = customers.filter(function (c) { return normalizePhone_(c.phone) === phone; })[0];
    if (existingCustomer) {
      updateRowById_('Customers', 'id', existingCustomer.id, function (cRow) {
        cRow.name = payload.customerName;
        cRow.totalOrders = Number(cRow.totalOrders || 0) + 1;
        cRow.totalSpent = Number(cRow.totalSpent || 0) + grandTotal;
        cRow.updatedAt = now;
        return cRow;
      });
    } else {
      appendRowBySchema_('Customers', {
        id: payload.customerId || ('cust_' + Utilities.getUuid().slice(0, 8)),
        email: '',
        name: payload.customerName,
        phone: phone,
        googleSub: '',
        totalOrders: 1,
        totalSpent: grandTotal,
        createdAt: now,
        updatedAt: now
      });
    }

    appendRowBySchema_('OrderHistory', {
      id: 'oh_' + Utilities.getUuid().slice(0, 8),
      orderId: orderId,
      previousStatus: '',
      newStatus: 'Pending',
      note: 'অর্ডার গ্রহণ করা হয়েছে (Order received)',
      actor: 'customer',
      createdAt: now
    });

    orderRecord.items = orderItems;
    return orderRecord;
  } finally {
    lock.releaseLock();
  }
}

function trackOrderPublic_(orderNumber, phone) {
  var normPhone = normalizePhone_(phone);
  if (!orderNumber || !normPhone) {
    throw new Error('VALIDATION_TRACKING: Order number and phone number required');
  }
  var ss = getSpreadsheet_();
  var orders = readSheetRows_(ss.getSheetByName('Orders'));
  var match = orders.filter(function (o) {
    return String(o.orderNumber).toUpperCase() === String(orderNumber).trim().toUpperCase() &&
      normalizePhone_(o.customerPhone) === normPhone;
  })[0];
  if (!match) {
    throw new Error('NOT_FOUND: No matching order found');
  }
  var history = readSheetRows_(ss.getSheetByName('OrderHistory'))
    .filter(function (h) { return h.orderId === match.id; })
    .map(stripInternalFields_);
  // Redact sensitive full street address & admin notes for public tracking
  return {
    orderNumber: match.orderNumber,
    status: match.status,
    paymentStatus: match.paymentStatus,
    paymentMethodName: match.paymentMethodName,
    district: match.district,
    grandTotal: match.grandTotal,
    courierName: match.courierName,
    courierTrackingNumber: match.courierTrackingNumber,
    courierTrackingUrl: match.courierTrackingUrl,
    createdAt: match.createdAt,
    updatedAt: match.updatedAt,
    history: history
  };
}

function generateCloudinarySignature_(payload) {
  var cfg = getConfig_();
  if (!cfg.cloudinaryApiSecret || !cfg.cloudinaryApiKey || !cfg.cloudinaryCloudName) {
    throw new Error('CONFIG_MISSING: Cloudinary credentials not configured in Script Properties');
  }
  var timestamp = Math.floor(Date.now() / 1000);
  var folder = String(payload.folder || 'seed-haven-bd').replace(/[^a-zA-Z0-9_-]/g, '');
  var toSign = 'folder=' + folder + '&timestamp=' + timestamp + cfg.cloudinaryApiSecret;
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, toSign);
  var signature = digest.map(function (b) {
    var v = (b < 0 ? b + 256 : b).toString(16);
    return v.length === 1 ? '0' + v : v;
  }).join('');
  return {
    cloudName: cfg.cloudinaryCloudName,
    apiKey: cfg.cloudinaryApiKey,
    timestamp: timestamp,
    folder: folder,
    signature: signature
  };
}

function createDriveBackup_(admin) {
  var cfg = getConfig_();
  var ss = getSpreadsheet_();
  var snapshot = getAdminBootstrap_(admin);
  var json = JSON.stringify(snapshot);
  var fileName = 'shbd-backup-' + Utilities.formatDate(new Date(), 'Asia/Dhaka', 'yyyyMMdd-HHmm') + '.json';
  if (cfg.backupFolderId) {
    var folder = DriveApp.getFolderById(cfg.backupFolderId);
    folder.createFile(fileName, json, MimeType.PLAIN_TEXT);
  } else {
    DriveApp.createFile(fileName, json, MimeType.PLAIN_TEXT);
  }
  appendRowBySchema_('AuditLogs', {
    id: 'aud_' + Utilities.getUuid().slice(0, 8),
    actorEmail: admin.email,
    action: 'BACKUP_CREATED',
    entityType: 'Spreadsheet',
    entityId: ss.getId(),
    summary: 'Created JSON backup ' + fileName,
    createdAt: new Date().toISOString()
  });
  return { fileName: fileName, createdAt: new Date().toISOString() };
}

function upsertRecord_(sheetName, payload, admin, auditAction) {
  var now = new Date().toISOString();
  var record = prepareSchemaObject_(sheetName, payload);
  var id = record.id || sheetName.slice(0, 3).toLowerCase() + '_' + Utilities.getUuid().slice(0, 8);
  record.id = id;
  if (SHEET_SCHEMAS[sheetName].indexOf('updatedAt') !== -1) {
    record.updatedAt = now;
  }
  if (SHEET_SCHEMAS[sheetName].indexOf('createdAt') !== -1 && !record.createdAt) {
    record.createdAt = now;
  }

  var updated = updateRowById_(sheetName, 'id', id, function () { return record; });
  if (!updated) {
    appendRowBySchema_(sheetName, record);
  }
  appendRowBySchema_('AuditLogs', {
    id: 'aud_' + Utilities.getUuid().slice(0, 8),
    actorEmail: admin.email,
    action: auditAction,
    entityType: sheetName,
    entityId: id,
    summary: auditAction + ' on ' + id,
    createdAt: now
  });
  return record;
}

function deleteRecordById_(sheetName, id, admin, auditAction) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  var rows = readSheetRows_(sheet);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i].id) === String(id)) {
      sheet.deleteRow(rows[i]._rowIndex);
      appendRowBySchema_('AuditLogs', {
        id: 'aud_' + Utilities.getUuid().slice(0, 8),
        actorEmail: admin.email,
        action: auditAction,
        entityType: sheetName,
        entityId: id,
        summary: 'Deleted ' + id,
        createdAt: new Date().toISOString()
      });
      return { deleted: true, id: id };
    }
  }
  return { deleted: false, id: id };
}

function adjustStockAtomic_(payload, admin) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var now = new Date().toISOString();
    var updated = updateRowById_('Products', 'id', payload.productId, function (row) {
      var prev = Number(row.stockQty || 0);
      var next = Math.max(0, prev + Number(payload.delta || 0));
      row.stockQty = next;
      row.updatedAt = now;
      appendRowBySchema_('StockHistory', {
        id: 'stk_' + Utilities.getUuid().slice(0, 8),
        productId: row.id,
        productName: row.nameBn || row.nameEn,
        sku: row.sku,
        delta: next - prev,
        previousQty: prev,
        newQty: next,
        reason: payload.reason || 'ManualAdjustment',
        referenceId: payload.referenceId || '',
        actor: admin.email,
        createdAt: now
      });
      return row;
    });
    return updated;
  } finally {
    lock.releaseLock();
  }
}

function updateOrderAtomic_(payload, admin) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = getSpreadsheet_();
    var now = new Date().toISOString();
    var prevStatus = '';
    var updated = updateRowById_('Orders', 'id', payload.id, function (row) {
      prevStatus = String(row.status || 'Pending');
      Object.keys(payload).forEach(function (k) {
        if (k !== 'id' && k !== 'createdAt' && k !== 'items' && k !== 'statusNote' && k !== '_rowIndex') {
          row[k] = payload[k];
        }
      });
      if (payload.status === 'Delivered' && row.paymentMethodId === 'pm_cod') {
        row.paymentStatus = 'Paid';
      }
      row.updatedAt = now;
      return row;
    });

    if (!updated) {
      throw new Error('NOT_FOUND: Order not found');
    }

    var orderItems = readSheetRows_(ss.getSheetByName('OrderItems')).filter(function (oi) {
      return oi.orderId === updated.id;
    });

    if (payload.status && payload.status !== prevStatus) {
      var nextStatus = String(payload.status);
      var shouldRestoreStock =
        (nextStatus === 'Cancelled' || nextStatus === 'Returned') &&
        prevStatus !== 'Cancelled' &&
        prevStatus !== 'Returned';
      var shouldDeductAgain =
        (prevStatus === 'Cancelled' || prevStatus === 'Returned') &&
        nextStatus !== 'Cancelled' &&
        nextStatus !== 'Returned';

      if (shouldRestoreStock || shouldDeductAgain) {
        var sign = shouldRestoreStock ? 1 : -1;
        orderItems.forEach(function (item) {
          var qty = Number(item.quantity || 0);
          updateRowById_('Products', 'id', item.productId, function (pRow) {
            var prevQty = Number(pRow.stockQty || 0);
            var nextQty = Math.max(0, prevQty + sign * qty);
            pRow.stockQty = nextQty;
            pRow.updatedAt = now;
            appendRowBySchema_('StockHistory', {
              id: 'stk_' + Utilities.getUuid().slice(0, 8),
              productId: pRow.id,
              productName: pRow.nameBn || pRow.nameEn,
              sku: pRow.sku,
              delta: sign * qty,
              previousQty: prevQty,
              newQty: nextQty,
              reason: nextStatus === 'Returned' ? 'OrderReturned' : 'OrderCancelled',
              referenceId: updated.orderNumber,
              actor: admin.email,
              createdAt: now
            });
            return pRow;
          });
        });
      }

      appendRowBySchema_('OrderHistory', {
        id: 'oh_' + Utilities.getUuid().slice(0, 8),
        orderId: updated.id,
        previousStatus: prevStatus,
        newStatus: nextStatus,
        note: payload.statusNote || ('Status changed from ' + prevStatus + ' to ' + nextStatus),
        actor: admin.email,
        createdAt: now
      });
    }

    appendRowBySchema_('AuditLogs', {
      id: 'aud_' + Utilities.getUuid().slice(0, 8),
      actorEmail: admin.email,
      action: 'ORDER_UPDATED',
      entityType: 'Orders',
      entityId: updated.orderNumber || payload.id,
      summary: 'Status: ' + (payload.status || prevStatus) + (payload.paymentStatus ? ', Payment: ' + payload.paymentStatus : ''),
      createdAt: now
    });

    updated.items = orderItems.map(stripInternalFields_);
    return updated;
  } finally {
    lock.releaseLock();
  }
}

function updateReviewStatus_(payload, admin) {
  var now = new Date().toISOString();
  var updated = updateRowById_('Reviews', 'id', payload.id, function (row) {
    if (payload.status) row.status = payload.status;
    if (payload.adminReply !== undefined) row.adminReply = String(payload.adminReply || '');
    row.updatedAt = now;
    return row;
  });
  if (updated) {
    appendRowBySchema_('AuditLogs', {
      id: 'aud_' + Utilities.getUuid().slice(0, 8),
      actorEmail: admin.email,
      action: 'REVIEW_MODERATION',
      entityType: 'Reviews',
      entityId: payload.id,
      summary: 'Review status -> ' + updated.status,
      createdAt: now
    });
  }
  return updated;
}

function updateSupportMessageStatus_(payload, admin) {
  var now = new Date().toISOString();
  var updated = updateRowById_('SupportMessages', 'id', payload.id, function (row) {
    row.status = payload.status || 'Replied';
    return row;
  });
  if (updated) {
    appendRowBySchema_('AuditLogs', {
      id: 'aud_' + Utilities.getUuid().slice(0, 8),
      actorEmail: admin.email,
      action: 'SUPPORT_UPDATED',
      entityType: 'SupportMessages',
      entityId: payload.id,
      summary: 'Support ticket -> ' + updated.status,
      createdAt: now
    });
  }
  return updated;
}

function saveSettings_(settingsObj, admin) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName('Settings');
  var now = new Date().toISOString();
  var rows = [['key', 'value', 'updatedAt']];
  Object.keys(settingsObj || {}).forEach(function (k) {
    if (!/secret|token|password|private|apiKey/i.test(k)) {
      rows.push([sanitizeCell_(k), sanitizeCell_(settingsObj[k]), now]);
    }
  });
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 3).setValues(rows);
  sheet.setFrozenRows(1);
  appendRowBySchema_('AuditLogs', {
    id: 'aud_' + Utilities.getUuid().slice(0, 8),
    actorEmail: admin.email,
    action: 'SETTINGS_SAVED',
    entityType: 'Settings',
    entityId: 'global',
    summary: 'Updated store configuration',
    createdAt: now
  });
  return settingsObj;
}

function syncSnapshotToSheet_(payload, admin) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    initializeSeedHavenDatabase();
    var syncedTabs = [];
    if (Array.isArray(payload.products)) {
      replaceSheetRows_('Products', payload.products);
      syncedTabs.push('Products(' + payload.products.length + ')');
    }
    if (Array.isArray(payload.categories)) {
      replaceSheetRows_('Categories', payload.categories);
      syncedTabs.push('Categories(' + payload.categories.length + ')');
    }
    if (Array.isArray(payload.coupons)) {
      replaceSheetRows_('Coupons', payload.coupons);
      syncedTabs.push('Coupons(' + payload.coupons.length + ')');
    }
    if (Array.isArray(payload.promotions)) {
      replaceSheetRows_('Promotions', payload.promotions);
      syncedTabs.push('Promotions(' + payload.promotions.length + ')');
    }
    if (Array.isArray(payload.banners)) {
      replaceSheetRows_('Banners', payload.banners);
      syncedTabs.push('Banners(' + payload.banners.length + ')');
    }
    if (Array.isArray(payload.deliveryZones)) {
      replaceSheetRows_('DeliveryZones', payload.deliveryZones);
      syncedTabs.push('DeliveryZones(' + payload.deliveryZones.length + ')');
    }
    if (Array.isArray(payload.paymentMethods)) {
      replaceSheetRows_('PaymentMethods', payload.paymentMethods);
      syncedTabs.push('PaymentMethods(' + payload.paymentMethods.length + ')');
    }
    if (Array.isArray(payload.homepageSections)) {
      replaceSheetRows_('HomepageSections', payload.homepageSections);
      syncedTabs.push('HomepageSections(' + payload.homepageSections.length + ')');
    }
    if (Array.isArray(payload.policies)) {
      replaceSheetRows_('Policies', payload.policies);
      syncedTabs.push('Policies(' + payload.policies.length + ')');
    }
    if (Array.isArray(payload.faqs)) {
      replaceSheetRows_('FAQs', payload.faqs);
      syncedTabs.push('FAQs(' + payload.faqs.length + ')');
    }
    if (payload.settings && typeof payload.settings === 'object') {
      saveSettings_(payload.settings, admin);
      syncedTabs.push('Settings');
    }
    appendRowBySchema_('AuditLogs', {
      id: 'aud_' + Utilities.getUuid().slice(0, 8),
      actorEmail: admin.email,
      action: 'CATALOG_SNAPSHOT_SYNC',
      entityType: 'Spreadsheet',
      entityId: getSpreadsheet_().getId(),
      summary: 'Synced ' + syncedTabs.join(', '),
      createdAt: new Date().toISOString()
    });
    return { syncedTabs: syncedTabs, syncedAt: new Date().toISOString() };
  } finally {
    lock.releaseLock();
  }
}

function createSupportMessage_(payload) {
  var msg = {
    id: 'msg_' + Utilities.getUuid().slice(0, 8),
    name: payload.name || '',
    phone: normalizePhone_(payload.phone || ''),
    email: payload.email || '',
    subject: payload.subject || 'General Inquiry',
    message: payload.message || '',
    status: 'New',
    createdAt: new Date().toISOString()
  };
  appendRowBySchema_('SupportMessages', msg);
  return msg;
}

function createVerifiedReview_(payload) {
  var ss = getSpreadsheet_();
  var orders = readSheetRows_(ss.getSheetByName('Orders'));
  var orderItems = readSheetRows_(ss.getSheetByName('OrderItems'));
  var phone = normalizePhone_(payload.phone || '');
  var match = orders.filter(function (o) {
    return String(o.orderNumber).toUpperCase() === String(payload.orderNumber || '').toUpperCase() &&
      normalizePhone_(o.customerPhone) === phone &&
      o.status === 'Delivered' &&
      orderItems.some(function (oi) { return oi.orderId === o.id && oi.productId === payload.productId; });
  })[0];
  if (!match) {
    throw new Error('VALIDATION_REVIEW: Only delivered orders for this product can submit a verified review');
  }
  var now = new Date().toISOString();
  var review = {
    id: 'rev_' + Utilities.getUuid().slice(0, 8),
    productId: payload.productId,
    orderId: match.id,
    customerName: match.customerName,
    customerPhoneMasked: phone.slice(0, 3) + '****' + phone.slice(-3),
    rating: Math.min(5, Math.max(1, Number(payload.rating || 5))),
    comment: payload.comment || '',
    isVerifiedPurchase: true,
    status: 'Pending',
    createdAt: now,
    updatedAt: now
  };
  appendRowBySchema_('Reviews', review);
  return review;
}

function getCustomerOrders_(email, phone) {
  var ss = getSpreadsheet_();
  var orders = readSheetRows_(ss.getSheetByName('Orders'));
  var orderItems = readSheetRows_(ss.getSheetByName('OrderItems'));
  var normPhone = phone ? normalizePhone_(phone) : '';
  var matched = orders.filter(function (o) {
    return (normPhone && normalizePhone_(o.customerPhone) === normPhone) ||
      (o.customerId && String(o.customerId).toLowerCase() === email);
  });
  return attachOrderItems_(matched, orderItems);
}
