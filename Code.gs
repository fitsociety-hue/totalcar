/**
 * 강동어울림복지관 차량통합관리 시스템 - Google Apps Script 백엔드 (v1.1)
 * 배포 시: [배포] > [새 배포] > 유형: 웹 앱 > 실행 주체: 나 > 액세스 권한: 모든 사용자(Anyone)
 */

const SHEETS_SCHEMA = {
  Users: ["user_id", "name", "team", "position", "password_hash", "phone", "email", "status", "created_at"],
  Vehicles: ["vehicle_id", "register_date", "model", "ownership", "insurance_start", "insurance_end", "status", "scrap_date", "current_mileage", "hipass_id", "note"],
  Insurance: ["insurance_id", "vehicle_id", "company", "company_phone", "claim_phone", "agent_name", "agent_phone", "policy_number", "start_date", "end_date", "premium", "pay_cycle", "pay_date", "coverage_liability_person", "coverage_liability_property", "coverage_self_injury", "coverage_self_car", "deductible"],
  DriveRequests: ["request_id", "team", "applicant_id", "applicant_name", "vehicle_id", "drive_date", "start_time", "end_time", "purpose", "approval_status", "approver_id", "reject_reason", "created_at"],
  DriveLogs: ["log_id", "vehicle_id", "date", "driver_id", "driver_name", "team", "depart_time", "arrival_time", "destination", "purpose", "start_km", "end_km", "distance_km", "companion", "hipass_balance", "request_id", "status"],
  Fuel: ["fuel_id", "vehicle_id", "date", "amount_won", "liter", "station", "unit_price", "mileage_at_fuel", "note"],
  Maintenance: ["maint_id", "vehicle_id", "in_date", "out_date", "reason", "detail", "cost_total", "insurance_claim", "self_pay_org", "self_pay_staff", "next_due_date", "note"],
  Accidents: ["accident_id", "vehicle_id", "date", "driver_id", "driver_name", "location", "accident_role", "damage_person_yn", "damage_person_detail", "damage_property_yn", "damage_property_detail", "counterpart_name", "counterpart_phone", "counterpart_insurance", "description", "claim_number", "insurance_process_date", "processed_amount", "linked_maint_id"],
  ApprovalLogs: ["approval_id", "target_month", "vehicle_id", "step_no", "step_name", "actor_id", "actor_name", "decision", "comment", "created_at"],
  Notifications: ["notif_id", "target_role", "title", "body", "is_read", "created_at"]
};

function hashPw(pw) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, "gd-vehicle-salt:" + pw);
  return raw.map(b => ("0" + ((b + 256) % 256).toString(16)).slice(-2)).join("");
}

function getSS() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function ensureSheets() {
  const ss = getSS();
  Object.keys(SHEETS_SCHEMA).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
      sh.appendRow(SHEETS_SCHEMA[name]);
    } else if (sh.getLastRow() === 0) {
      sh.appendRow(SHEETS_SCHEMA[name]);
    }
  });
  const users = readSheet(ss, "Users");
  if (users.length === 0) seedInitialData(ss);
  return ss;
}

function seedInitialData(ss) {
  const pw = hashPw("1234");
  const uRows = [
    ["1001", "김용필", "전략기획팀", "팀장", pw, "070-4215-1664", "alias1004@gde.or.kr", "재직", "2025-01-02"],
    ["1002", "박지현", "지역연계팀", "차량담당자", pw, "02-478-0741", "jihyun@gde.or.kr", "재직", "2025-01-02"],
    ["1003", "이은하", "전략기획팀", "팀원", pw, "02-478-0742", "eunha@gde.or.kr", "재직", "2025-03-01"],
    ["1004", "조진아", "맞춤지원팀", "팀장", pw, "02-478-0743", "jina@gde.or.kr", "재직", "2025-01-02"],
    ["1005", "김세윤", "사무국", "사무국장", pw, "02-478-0740", "seyoon@gde.or.kr", "재직", "2025-01-02"],
    ["1006", "윤제원", "관장실", "관장", pw, "010-4600-9271", "director@gde.or.kr", "재직", "2025-01-02"]
  ];
  uRows.forEach(r => ss.getSheetByName("Users").appendRow(r));

  const vRows = [
    ["365라 1271", "2024-03-15", "스타리아 9인승", "기관소유", "2026-01-11", "2027-01-10", "운행가능", "", 0, "", "복지관 승합차"],
    ["135버 8694", "2024-06-20", "카니발 4인승 휠체어특장차", "기관소유", "2026-06-20", "2027-06-19", "운행가능", "", 0, "", "휠체어 리프트 장착"],
    ["316서 8752", "2025-05-10", "모닝 5인승", "기관소유", "2026-05-10", "2027-05-09", "운행가능", "", 0, "", "방문상담 및 근거리 업무용"]
  ];
  vRows.forEach(r => ss.getSheetByName("Vehicles").appendRow(r));

  const iRows = [
    ["INS0001", "365라 1271", "삼성화재", "1588-5114", "1588-5114", "", "", "", "2026-01-11", "2027-01-10", 0, "일시납", "", "무한", "5억원", "1억원", "가입", 200000],
    ["INS0002", "135버 8694", "삼성화재", "1588-5114", "1588-5114", "", "", "", "2026-06-20", "2027-06-19", 0, "일시납", "", "무한", "5억원", "1억원", "가입", 200000],
    ["INS0003", "316서 8752", "현대해상", "1588-5656", "1588-5656", "", "", "", "2026-05-10", "2027-05-09", 0, "일시납", "", "무한", "5억원", "1억원", "가입", 200000]
  ];
  iRows.forEach(r => ss.getSheetByName("Insurance").appendRow(r));
}

function readSheet(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const vals = sh.getDataRange().getValues();
  const headers = vals[0];
  return vals.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, idx) => {
      let v = row[idx];
      if (v instanceof Date) {
        v = Utilities.formatDate(v, "Asia/Seoul", h === "created_at" ? "yyyy-MM-dd HH:mm" : "yyyy-MM-dd");
      }
      obj[h] = v;
    });
    return obj;
  });
}

function fetchAllState(ss) {
  const users = readSheet(ss, "Users").map(u => {
    const copy = Object.assign({}, u);
    delete copy.password_hash;
    return copy;
  });
  return {
    users: users,
    vehicles: readSheet(ss, "Vehicles"),
    insurances: readSheet(ss, "Insurance"),
    requests: readSheet(ss, "DriveRequests").reverse(),
    logs: readSheet(ss, "DriveLogs").reverse(),
    fuel: readSheet(ss, "Fuel").reverse(),
    maintenance: readSheet(ss, "Maintenance").reverse(),
    accidents: readSheet(ss, "Accidents").reverse(),
    approvals: readSheet(ss, "ApprovalLogs").reverse(),
    notifications: readSheet(ss, "Notifications").reverse()
  };
}

function nextId(ss, sheetName, prefix) {
  const sh = ss.getSheetByName(sheetName);
  const n = Math.max(1, sh.getLastRow());
  return prefix + ("0000" + n).slice(-4);
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const ss = ensureSheets();
  return jsonOut({ ok: true, state: fetchAllState(ss) });
}

function doPost(e) {
  const ss = ensureSheets();
  const body = JSON.parse(e.postData.contents || "{}");
  const action = body.action || "";
  const d = body.data || {};
  const nowStr = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd HH:mm");
  const todayStr = Utilities.formatDate(new Date(), "Asia/Seoul", "yyyy-MM-dd");

  if (action === "login") {
    const users = readSheet(ss, "Users");
    const hit = users.find(u => String(u.user_id) === String(d.user_id) && u.password_hash === hashPw(d.password || ""));
    if (!hit) return jsonOut({ ok: false, error: "고유 ID 또는 비밀번호가 올바르지 않습니다." });
    delete hit.password_hash;
    return jsonOut({ ok: true, user: hit });
  }

  if (action === "register") {
    const users = readSheet(ss, "Users");
    const uid = String(1001 + users.length);
    ss.getSheetByName("Users").appendRow([uid, d.name, d.team, d.position || "팀원", hashPw(d.password || ""), d.phone || "", d.email || "", "재직", todayStr]);
    return jsonOut({ ok: true, user: { user_id: uid, name: d.name, team: d.team, position: d.position || "팀원" }, state: fetchAllState(ss) });
  }

  if (action === "add_vehicle") {
    ss.getSheetByName("Vehicles").appendRow([d.vehicle_id, todayStr, d.model, "기관소유", "", "", "운행가능", "", Number(d.current_mileage || 0), d.hipass_id || "", d.note || ""]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "update_vehicle_status") {
    const sh = ss.getSheetByName("Vehicles");
    const vals = sh.getDataRange().getValues();
    for (let i = 1; i < vals.length; i++) {
      if (vals[i][0] === d.vehicle_id) {
        sh.getRange(i + 1, 7).setValue(d.status);
        sh.getRange(i + 1, 8).setValue(d.status === "폐차" ? todayStr : "");
      }
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "update_vehicle") {
    const origVid = String(d.orig_vehicle_id || d.vehicle_id || "").trim();
    const vid = String(d.vehicle_id || "").trim();
    const model = String(d.model || "").trim();
    if (!origVid || !vid || !model) return jsonOut({ ok: false, error: "차량번호와 차종을 입력해 주세요." });
    const sh = ss.getSheetByName("Vehicles");
    const vals = sh.getDataRange().getValues();
    if (origVid !== vid && vals.slice(1).some(r => r[0] === vid)) {
      return jsonOut({ ok: false, error: "이미 등록된 차량번호(" + vid + ")입니다." });
    }
    for (let i = 1; i < vals.length; i++) {
      if (vals[i][0] === origVid) {
        sh.getRange(i + 1, 1, 1, 11).setValues([[
          vid,
          d.register_date || vals[i][1],
          model,
          d.ownership || "기관소유",
          d.insurance_start || "",
          d.insurance_end || "",
          d.status || "운행가능",
          (d.status === "폐차") ? todayStr : "",
          Number(d.current_mileage || 0),
          d.hipass_id || "",
          d.note || ""
        ]]);
      }
    }
    if (origVid !== vid) {
      ["Insurance", "DriveRequests", "DriveLogs", "Fuel", "Maintenance", "Accidents", "ApprovalLogs"].forEach(sName => {
        const sSh = ss.getSheetByName(sName);
        if (!sSh || sSh.getLastRow() < 2) return;
        const sVals = sSh.getDataRange().getValues();
        const colIdx = sVals[0].indexOf("vehicle_id");
        if (colIdx < 0) return;
        for (let r = 1; r < sVals.length; r++) {
          if (sVals[r][colIdx] === origVid) sSh.getRange(r + 1, colIdx + 1).setValue(vid);
        }
      });
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "delete_vehicle") {
    const vid = String(d.vehicle_id || "").trim();
    const sh = ss.getSheetByName("Vehicles");
    const vals = sh.getDataRange().getValues();
    for (let i = vals.length - 1; i >= 1; i--) {
      if (vals[i][0] === vid) sh.deleteRow(i + 1);
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "add_insurance") {
    const iid = nextId(ss, "Insurance", "INS");
    ss.getSheetByName("Insurance").appendRow([iid, d.vehicle_id, d.company, d.company_phone || "", d.claim_phone || "", "", "", d.policy_number || "", d.start_date, d.end_date, Number(d.premium || 0), "일시납", "", "무한", "5억원", "1억원", "가입", 200000]);
    const sh = ss.getSheetByName("Vehicles");
    const vals = sh.getDataRange().getValues();
    for (let i = 1; i < vals.length; i++) {
      if (vals[i][0] === d.vehicle_id) {
        sh.getRange(i + 1, 5).setValue(d.start_date);
        sh.getRange(i + 1, 6).setValue(d.end_date);
      }
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "create_request") {
    const reqs = readSheet(ss, "DriveRequests");
    const conflict = reqs.find(r => r.vehicle_id === d.vehicle_id && r.drive_date === d.drive_date && ["대기", "승인"].includes(r.approval_status) && !(r.end_time <= d.start_time || r.start_time >= d.end_time));
    if (conflict) return jsonOut({ ok: false, error: "예약 중복: " + conflict.applicant_name + "님 건(" + conflict.start_time + "~" + conflict.end_time + ")과 겹칩니다." });
    const rid = nextId(ss, "DriveRequests", "REQ");
    ss.getSheetByName("DriveRequests").appendRow([rid, d.team, d.applicant_id, d.applicant_name, d.vehicle_id, d.drive_date, d.start_time, d.end_time, d.purpose, "대기", "", "", nowStr]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "decide_request") {
    const sh = ss.getSheetByName("DriveRequests");
    const vals = sh.getDataRange().getValues();
    let reqObj = null;
    for (let i = 1; i < vals.length; i++) {
      if (vals[i][0] === d.request_id) {
        sh.getRange(i + 1, 10).setValue(d.decision);
        sh.getRange(i + 1, 11).setValue(d.approver_id || "");
        sh.getRange(i + 1, 12).setValue(d.decision === "반려" ? (d.reject_reason || "") : "");
        reqObj = vals[i];
      }
    }
    if (d.decision === "승인" && reqObj) {
      const lid = nextId(ss, "DriveLogs", "LOG");
      ss.getSheetByName("DriveLogs").appendRow([lid, reqObj[4], reqObj[5], reqObj[2], reqObj[3], reqObj[1], reqObj[6], reqObj[7], "", reqObj[8], 0, 0, 0, "", 0, reqObj[0], "미작성"]);
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "save_log") {
    const startKm = Number(d.start_km || 0);
    const endKm = Number(d.end_km || 0);
    if (endKm < startKm) return jsonOut({ ok: false, error: "도착 km는 출발 km보다 크거나 같아야 합니다." });
    const dist = endKm - startKm;
    const sh = ss.getSheetByName("DriveLogs");
    const vals = sh.getDataRange().getValues();
    let updated = false;
    for (let i = 1; i < vals.length; i++) {
      if (d.log_id && vals[i][0] === d.log_id) {
        sh.getRange(i + 1, 7, 1, 11).setValues([[d.depart_time, d.arrival_time, d.destination, d.purpose, startKm, endKm, dist, d.companion || "", Number(d.hipass_balance || 0), d.request_id || "", "작성완료"]]);
        updated = true;
      }
    }
    if (!updated) {
      const lid = nextId(ss, "DriveLogs", "LOG");
      sh.appendRow([lid, d.vehicle_id, d.date, d.driver_id, d.driver_name, d.team, d.depart_time, d.arrival_time, d.destination, d.purpose, startKm, endKm, dist, d.companion || "", Number(d.hipass_balance || 0), d.request_id || "", "작성완료"]);
    }
    const vSh = ss.getSheetByName("Vehicles");
    const vVals = vSh.getDataRange().getValues();
    for (let i = 1; i < vVals.length; i++) {
      if (vVals[i][0] === d.vehicle_id && endKm > Number(vVals[i][8] || 0)) {
        vSh.getRange(i + 1, 9).setValue(endKm);
      }
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "add_fuel") {
    const fid = nextId(ss, "Fuel", "FUEL");
    const unit = Math.round(Number(d.amount_won) / Number(d.liter));
    ss.getSheetByName("Fuel").appendRow([fid, d.vehicle_id, d.date, Number(d.amount_won), Number(d.liter), d.station || "", unit, Number(d.mileage_at_fuel || 0), d.note || ""]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "add_maintenance") {
    const mid = nextId(ss, "Maintenance", "MNT");
    ss.getSheetByName("Maintenance").appendRow([mid, d.vehicle_id, d.in_date, d.out_date || "", d.reason, d.detail, Number(d.cost_total || 0), d.insurance_claim ? 1 : 0, Number(d.self_pay_org || 0), Number(d.self_pay_staff || 0), d.next_due_date || "", d.note || ""]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "add_accident") {
    const aid = nextId(ss, "Accidents", "ACC");
    ss.getSheetByName("Accidents").appendRow([aid, d.vehicle_id, d.date, d.driver_id, d.driver_name, d.location, d.accident_role, d.damage_person_yn ? 1 : 0, d.damage_person_detail || "", d.damage_property_yn ? 1 : 0, d.damage_property_detail || "", d.counterpart_name || "", d.counterpart_phone || "", d.counterpart_insurance || "", d.description, d.claim_number || "", "", 0, ""]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "add_approval") {
    const apid = nextId(ss, "ApprovalLogs", "APR");
    ss.getSheetByName("ApprovalLogs").appendRow([apid, d.target_month, d.vehicle_id || "전체", Number(d.step_no), d.step_name, d.actor_id, d.actor_name, d.decision || "승인", d.comment || "", nowStr]);
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  if (action === "read_notifs") {
    const sh = ss.getSheetByName("Notifications");
    if (sh.getLastRow() >= 2) {
      sh.getRange(2, 5, sh.getLastRow() - 1, 1).setValue(1);
    }
    return jsonOut({ ok: true, state: fetchAllState(ss) });
  }

  return jsonOut({ ok: false, error: "알 수 없는 요청입니다: " + action });
}
