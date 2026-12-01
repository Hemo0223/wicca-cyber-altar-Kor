// 사용법:  node test-logic.mjs digital_altar.html
// HTML 안의 "// @logic-start" ~ "// @logic-end" 구간만 잘라 Node에서 실행합니다.
// 모든 테스트가 통과하면 종료 코드 0, 하나라도 실패하면 1 (CI에서 그대로 쓸 수 있음)
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'digital_altar.html';
const html = readFileSync(file, 'utf8');
const match = html.match(/\/\/ @logic-start\n([\s\S]*?)\/\/ @logic-end/);
if (!match) {
    console.error('로직 구간 표시(@logic-start / @logic-end)를 찾지 못했습니다.');
    process.exit(2);
}

const logic = new Function(`${match[1]}\nreturn { runSelfTests, getMoonAge };`)();
const results = logic.runSelfTests();

for (const r of results) {
    console.log(`${r.pass ? '✅' : '❌'} ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
}

// ----- 참고: 수정 전 코드와 비교 -----
console.log('\n--- 수정 전 코드와 비교 ---');

// 옛 셔플: sort(() => Math.random() - 0.5)
const N = 60000, oldCounts = {};
for (let i = 0; i < N; i++) {
    const k = [0, 1, 2].sort(() => Math.random() - 0.5).join('');
    oldCounts[k] = (oldCounts[k] || 0) + 1;
}
console.log('옛 셔플 순열 분포 (이상적으로는 전부 약 10000):', oldCounts);

// 옛 달 위상 공식 (1~2월 보정 없음)
function legacyMoonAge(d) {
    const day = d.getUTCDate(), month = d.getUTCMonth() + 1, year = d.getUTCFullYear();
    const c = Math.floor(year / 100), e = 2 - c + Math.floor(c / 4);
    const jd = Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + e - 1524.5;
    return (jd - 2451549.5) % 29.5305882;
}
for (const iso of ['2024-01-11T12:00Z', '2024-02-09T23:00Z', '2025-03-29T11:00Z']) {
    const d = new Date(iso);
    console.log(`${iso.slice(0, 10)} 실제 신월 → 옛 공식 월령 ${legacyMoonAge(d).toFixed(2)}일 / 새 공식 ${logic.getMoonAge(d).toFixed(2)}일 (0 또는 29.5에 가까워야 정답)`);
}

const failed = results.filter(r => !r.pass).length;
console.log(`\n총 ${results.length}개 중 ${results.length - failed}개 통과`);
process.exit(failed ? 1 : 0);
