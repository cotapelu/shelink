import { describe, it, expect } from "vitest";
import { parseSms, splitSmsBatch } from "@/lib/sms-parser";

describe("sms-parser", () => {
  describe("parseSms", () => {
    it("should parse basic SMS with case number and court", () => {
      const text = `【湖北省武汉市人民法院】案件号：(2024)鄂01民初123号，开庭时间：2024-05-20 09:00`;
      const result = parseSms(text);
      expect(result.smsType).toBeDefined(); // type classified
      expect(result.caseNumbers).toContain("(2024)鄂01民初123号");
      expect(result.court).toBe("湖北省武汉市人民法院");
      expect(result.dates).toContain("2024-05-20 09:00");
      expect(result.hearingDate).toBe("2024-05-20 09:00");
    });

    it("should extract URLs and platforms", () => {
      const text = `请登录 https://court.gov.cn/case/view 查看详情`;
      const result = parseSms(text);
      expect(result.urls).toContain("https://court.gov.cn/case/view");
      expect(result.platforms).toContain("人民法院在线服务");
    });

    it("should extract phone numbers", () => {
      const text = `联系电话：024-12345678，咨询电话：024-87654321`;
      const result = parseSms(text);
      expect(result.phones).toContain("024-12345678");
      expect(result.phones).toContain("024-87654321");
    });

    it("should extract amounts", () => {
      const text = `标的金额：¥50,000.00元，诉讼费：500元`;
      const result = parseSms(text);
      expect(result.amounts.some(a => a.includes("50000") || a.includes("50,000"))).toBe(true);
    });

    it("should parse appeal deadline", () => {
      const text = `如不服本判决，可在送达之日起15日内向本院提起上诉`;
      const result = parseSms(text);
      expect(result.appealDeadline).toBe("15日");
    });

    it("should split SMS batch on blank lines", () => {
      const batch = `SMS 1 content

SMS 2 content`;
      const parts = splitSmsBatch(batch);
      expect(parts).toHaveLength(2);
      expect(parts[0]).toBe("SMS 1 content");
      expect(parts[1]).toBe("SMS 2 content");
    });
  });
});
// ━━━ CYCLE-AUTO-72: khoá hành vi các hàm trích xuất vừa tách ra khỏi parseSms ━━━
import {
  collectMatches,
  firstMatch,
  extractCourt,
  extractKeyDates,
  extractSingle
} from "@/lib/sms-parser";

describe("sms-parser — extracted helpers", () => {
  it("collectMatches: gom mọi khớp rồi khử trùng", () => {
    expect(collectMatches("a1 a2 a1", [/a\d/g])).toEqual(["a1", "a2"]);
    expect(collectMatches("nothing", [/a\d/g])).toEqual([]);
  });

  it("firstMatch: trả khớp đầu tiên, không có thì null", () => {
    expect(firstMatch("b1", [/a\d/g, /b\d/g])?.[0]).toBe("b1");
    expect(firstMatch("zz", [/a\d/g])).toBeNull();
  });

  it("extractCourtSingle: chỉ nhận tên kết thúc bằng hậu tố tòa/trọng tài", () => {
    expect(extractCourt("【湖北省武汉市人民法院】开庭")).toBe("湖北省武汉市人民法院");
    expect(extractCourt("武汉仲裁委员会仲裁")).toBe("武汉仲裁委员会");
    expect(extractCourt(" không có tòa nào ")).toBeNull();
  });

  it("extractKeyDatesSingle: đủ 3 ngày then chốt, không có thì null", () => {
    const k = extractKeyDates("立案日期2024-01-02，判决日期2024-03-04，可在送达之日起15日内向本院提起上诉");
    expect(k.filingDate).toBe("2024-01-02");
    expect(k.judgmentDate).toBe("2024-03-04");
    expect(k.appealDeadline).toBe("15日");
    expect(extractKeyDates("không có gì")).toEqual({
      filingDate: null, judgmentDate: null, appealDeadline: null
    });
  });

  it("extractSingleField: ưu tiên nhóm 1, không có thì nguyên khớp", () => {
    // pattern KHONG co co /g -> co nhóm -> lay nhom 1
    expect(extractSingle("审判员张三", [/审判员(.+)/])).toBe("张三");
    // pattern khong co nhóm -> lay nguyên khớp
    expect(extractSingle("第3法庭", [/第\d法庭/])).toBe("第3法庭");
    expect(extractSingle("không có", [/审判员(.+)/])).toBeNull();
  });

  it("BĂY co /g: String.match tra ve danh sách khớp NGUYÊN, mất nhóm", () => {
    // Với cờ /g, String.match KHÔNG trả capture group → m[1] undefined
    // → extractSingle rơi về nguyên khớp. Các PAT_JUDGE/PAT_CLERK gốc
    // cố tình KHÔNG dùng /g nên behaviour đúng như mong đợi.
    expect(extractSingle("审判员张三", [/审判员(.+)/g])).toBe("审判员张三");
  });
});
