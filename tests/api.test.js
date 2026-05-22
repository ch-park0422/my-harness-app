import { describe, it, expect } from 'vitest';

const BASE_URL = 'http://localhost:3000';

// backend/src/schemas/error.js 의 공통 에러 스키마 검증 헬퍼
function expectErrorSchema(body) {
  expect(body).toHaveProperty('statusCode');
  expect(body).toHaveProperty('error');
  expect(body).toHaveProperty('message');
  expect(typeof body.statusCode).toBe('number');
  expect(typeof body.error).toBe('string');
  expect(typeof body.message).toBe('string');
}

// ─── GET /health ─────────────────────────────────────────────────────────────

describe('GET /health', () => {
  it('상태 코드 200을 반환한다', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    expect(res.status).toBe(200);
  });

  it('status: "ok" 와 ISO 형식의 timestamp 를 반환한다', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    const body = await res.json();

    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('string');
    expect(() => new Date(body.timestamp).toISOString()).not.toThrow();
  });
});

// ─── GET /api/users ──────────────────────────────────────────────────────────

describe('GET /api/users', () => {
  it('200(DB 정상) 또는 500(DB 미가용) 중 하나를 반환한다', async () => {
    const res = await fetch(`${BASE_URL}/api/users`);
    expect([200, 500]).toContain(res.status);
  });

  it('200 응답 시 data 필드가 배열로 반환된다', async () => {
    const res = await fetch(`${BASE_URL}/api/users`);
    const body = await res.json();

    if (res.status === 500) {
      expectErrorSchema(body);
      return;
    }

    expect(body).toHaveProperty('data');
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('200 응답 시 사용자 객체는 id, email, name 필드를 포함한다', async () => {
    const res = await fetch(`${BASE_URL}/api/users`);
    const body = await res.json();

    if (res.status === 500) {
      expectErrorSchema(body);
      return;
    }

    if (body.data.length === 0) return; // DB가 비어 있으면 스킵

    const user = body.data[0];
    expect(user).toHaveProperty('id');
    expect(user).toHaveProperty('email');
    expect(user).toHaveProperty('name');
  });
});

// ─── 공통 에러 스키마 검증 ────────────────────────────────────────────────────

describe('공통 에러 스키마 (backend/src/schemas/error.js)', () => {
  it('존재하지 않는 라우트는 404와 에러 스키마를 반환한다', async () => {
    const res = await fetch(`${BASE_URL}/nonexistent`);
    const body = await res.json();

    expect(res.status).toBe(404);
    expectErrorSchema(body);
  });

  it('잘못된 HTTP 메서드 요청은 에러 스키마를 반환한다', async () => {
    const res = await fetch(`${BASE_URL}/health`, { method: 'POST' });
    const body = await res.json();

    expect(res.status).toBeGreaterThanOrEqual(400);
    expectErrorSchema(body);
  });

  it('/api/users DB 에러 응답도 에러 스키마를 유지한다 (서버 500 시)', async () => {
    // DB 연결이 끊긴 환경에서 실행 시 500 + errorSchema 를 반환해야 한다.
    // 정상 DB 환경에서는 200이므로 스키마 분기 검증
    const res = await fetch(`${BASE_URL}/api/users`);
    const body = await res.json();

    if (res.status === 500) {
      expectErrorSchema(body);
    } else {
      expect(res.status).toBe(200);
      expect(body).toHaveProperty('data');
    }
  });
});
