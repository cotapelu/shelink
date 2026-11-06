/*
 * Copyright 2026 叶森 (Sen Ye) - Original work
 * Copyright 2026 COTAPELU - Modifications and additions
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * This file is part of a derivative work based on the original MIT-licensed project.
 * Original author: 叶森 (Sen Ye) - Copyright 2026
 */
/**
 * Enterprise API Client with full observability, resilience, and security
 *
 * IMPROVEMENTS (AGENTS.md v2.0 TIER 1):
 * - Modular architecture (request-builder, retry-handler, error-mapper, circuit-breaker)
 * - Correlation IDs for distributed tracing
 * - Circuit breaker on all external calls (production only)
 * - Retry with exponential backoff + jitter
 * - Timeout on all requests
 * - Structured error responses with codes
 * - Request/response logging in dev mode (JSON)
 * - Metrics recording (Prometheus format)
 * - No blocking I/O (uses native fetch)
 */

import { CircuitBreaker, createCircuitBreaker, CircuitState } from './circuit-breaker';
import { executeRequest } from './execute-request-runner';
import type { ApiResponse, RequestOptions } from './execute-request-lib';

export type { ApiResponse, RequestOptions };

// Configuration

const CIRCUIT_BREAKER_ENABLED = process.env.NODE_ENV === 'production';

// Circuit breaker instances cache per endpoint
const breakerCache = new Map<string, CircuitBreaker<(...args: any[]) => Promise<any>>>();

function getOrCreateBreaker(endpoint: string, method: string): CircuitBreaker<(...args: any[]) => Promise<any>> {
  const key = `${method}:${endpoint}`;
  if (!breakerCache.has(key)) {
    const boundExecute = (token: string | null, options?: RequestOptions) =>
      executeRequest(token, endpoint, method, options);
    const breaker = createCircuitBreaker(boundExecute, {
      failureThreshold: 5,
      resetTimeout: 60000,
      halfOpenMaxCalls: 3,
      onStateChange: (state) => {
        console.info(`[CircuitBreaker] ${key} state: ${state}`);
      },
    });
    breakerCache.set(key, breaker);
  }
  return breakerCache.get(key)!;
}


export class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const method = options.method || 'GET';
    const token = options.token ?? this.token; // Prefer per-request token

    if (CIRCUIT_BREAKER_ENABLED) {
      const breaker = getOrCreateBreaker(endpoint, method);
      return await breaker.call(token, options);
    }

    return await executeRequest<T>(token, endpoint, method, options);
  }

  get<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  post<T>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body,
    });
  }

  put<T>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body,
    });
  }

  patch<T>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body,
    });
  }

  delete<T>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  getBreakerState(endpoint: string, method: string = 'GET'): CircuitState | null {
    const key = `${method}:${endpoint}`;
    const breaker = breakerCache.get(key);
    return breaker ? breaker.getState() : null;
  }

  resetBreaker(endpoint?: string, method: string = 'GET'): void {
    if (endpoint) {
      const key = `${method}:${endpoint}`;
      const breaker = breakerCache.get(key);
      if (breaker) breaker.reset();
    } else {
      breakerCache.forEach(breaker => breaker.reset());
    }
  }
}

export const api = new ApiClient();
export default api;
