# WMS App — API Usage Reference

Base path for all endpoints: `https://market99.tech/tmp/ynex/wms_api/`

## 1. Authentication
| Function | Method & Endpoint | Used In | Purpose |
| :--- | :--- | :--- | :--- |
| `loginUser` | `POST login.php` | `src/context/AuthContext.tsx` | Authenticates user with `email` and `password`. |

---

## 2. WMS Packing & Container Registration
Used by both **WMS Packing** (`app/(tabs)/packing/wms-registration.tsx`) and **Container Loading** (`app/(tabs)/packing/container-registration.tsx`) via `src/hooks/useDocumentRegistrationSession.ts`.

| Function | Method & Endpoint | Used In | Purpose |
| :--- | :--- | :--- | :--- |
| `getDocuments` | `GET wms_api.php?action=get_documents` | `src/hooks/useDocumentRegistrationSession.ts`, `app/(tabs)/putaway/index.tsx` | Fetches all available `SCND` documents (also used as fallback in Putaway if assignments return empty). |
| `getUserRegistrations` | `GET wms_api.php?action=get_user_registrations&user_id=...` | `src/hooks/useDocumentRegistrationSession.ts` | Loads documents & departments registered to the current user for the **Scan** tab. |
| `registerDocument` | `POST wms_api.php?action=register` | `src/hooks/useDocumentRegistrationSession.ts` | Registers selected departments for a document; triggers background picklist caching on success. |
| `syncDocumentScanningData` / `fetchAndCacheScanningData` | `POST/GET scanning_data` (fallback `scanning_data.php`) | `src/hooks/useDocumentRegistrationSession.ts`, `src/hooks/useWmsScanningSession.ts`, `src/hooks/useContainerScanningSession.ts` | Downloads and caches picklist lines & barcode lookup tables locally for a document. |

---

## 3. WMS Packing & Container Scanning
Used during active barcode scanning in `app/(tabs)/packing/wms-scanning.tsx` (via `src/hooks/useWmsScanningSession.ts`) and `app/(tabs)/packing/container-scanning.tsx` (via `src/hooks/useContainerScanningSession.ts`).

| Function | Method & Endpoint | Used In | Purpose |
| :--- | :--- | :--- | :--- |
| `findItem` (`findItemRemote`) | Local cache first, fallback `GET wms_api.php?action=find_item&doc_no=...&itemcode=...` | `src/hooks/useWmsScanningSession.ts`, `src/hooks/useContainerScanningSession.ts` | Validates scanned barcode/SKU against the document's picklist or remote server. |
| `saveScan` | `POST wms_api.php?action=save_scan` | `src/hooks/useWmsScanningSession.ts` | Saves each scanned/revised/cancelled line item to the server during final batch submit. |
| `cancelScan` | `POST wms_api.php?action=cancel_scan` | `src/hooks/useWmsScanningSession.ts` | Marks a saved scan line as cancelled with remarks during batch submit. |
| `submitScan` | `POST wms_api.php?action=submit_scan` | `src/hooks/useWmsScanningSession.ts` | Finalizes and submits the packing batch for `doc_no` and `departments`. |

---

## 4. Putaway Module
Used in `app/(tabs)/putaway/index.tsx` and `app/(tabs)/putaway/scanning.tsx`.

| Function | Method & Endpoint | Used In | Purpose |
| :--- | :--- | :--- | :--- |
| `getPutawayUserAssignments` | `POST putaway_user` (fallback `putaway_user.php`) | `app/(tabs)/putaway/index.tsx` | Fetches GRN and department assignments for the logged-in user. |
| `validateBinMaster` | `POST get_bin_master` (fallback `get_bin_master.php`) | `app/(tabs)/putaway/index.tsx` | Validates scanned/entered bin location against the bin master. |
| `syncPutawayGrnData` / `fetchAndCachePutawayGrnItems` | `POST/GET pending_grn_items` (fallback `pending_grn_items.php`) | `app/(tabs)/putaway/index.tsx` | Downloads and caches pending GRN items & `vouch_date` locally before putaway scanning. |
| `saveGrn` | `POST save_grn.php` | `app/(tabs)/putaway/scanning.tsx` | Saves each putaway item (`grn`, `department`, `vouchdate`, `bin_code`, `item_code`, `qty`, `userid`) during submit. |
| `submitGrn` | `POST submit_grn.php` | `app/(tabs)/putaway/scanning.tsx` | Finalizes and submits the GRN putaway batch (`grn`, `department`, `vouchdate`). |

---

## 5. Defined in `src/services/api.ts` (Currently Unused in UI)
These helpers are exported from `src/services/api.ts` but have no active call sites in `app/` or `src/`:
- `getAllScanningData` (`GET wms_api.php?action=get_all_scanning_data`)
- `getScanSummary` (`GET wms_api.php?action=scan_summary`)
- `updatePackedQty` (`POST wms_api.php?action=update_packed_qty`)
