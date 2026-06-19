<script setup lang="ts">
import { ref, computed } from 'vue';
import type { QualityCheckResult, SequenceQualityReport } from '../types';

const props = defineProps<{
  result: QualityCheckResult | null;
}>();

const expandedReports = ref<Set<string>>(new Set());

function toggleReport(seqId: string) {
  if (expandedReports.value.has(seqId)) {
    expandedReports.value.delete(seqId);
  } else {
    expandedReports.value.add(seqId);
  }
}

const statusConfig = computed(() => {
  if (!props.result) return { label: '未检查', color: 'gray', bgColor: 'bg-gray-500', textColor: 'text-gray-400' };
  switch (props.result.overallStatus) {
    case 'pass':
      return { label: '通过', color: 'green', bgColor: 'bg-emerald-500', textColor: 'text-emerald-400' };
    case 'warning':
      return { label: '警告', color: 'yellow', bgColor: 'bg-yellow-500', textColor: 'text-yellow-400' };
    case 'error':
      return { label: '错误', color: 'red', bgColor: 'bg-red-500', textColor: 'text-red-400' };
    default:
      return { label: '未知', color: 'gray', bgColor: 'bg-gray-500', textColor: 'text-gray-400' };
  }
});

function formatPosition(pos: number): string {
  return `${pos} bp`;
}

function getReportStatus(report: SequenceQualityReport): string {
  if (report.hasErrors) return 'error';
  if (report.warnings.length > 0) return 'warning';
  return 'pass';
}
</script>

<template>
  <div class="space-y-3">
    <!-- Summary -->
    <div
      v-if="result"
      class="flex items-center justify-between p-3 rounded-lg border"
      :class="{
        'bg-emerald-900/20 border-emerald-700/50': result.overallStatus === 'pass',
        'bg-yellow-900/20 border-yellow-700/50': result.overallStatus === 'warning',
        'bg-red-900/20 border-red-700/50': result.overallStatus === 'error'
      }"
    >
      <div class="flex items-center gap-3">
        <div class="w-3 h-3 rounded-full" :class="statusConfig.bgColor"></div>
        <span class="font-medium" :class="statusConfig.textColor">
          质量预检：{{ statusConfig.label }}
        </span>
      </div>
      <div class="flex items-center gap-4 text-xs text-gray-400">
        <span>序列数: {{ result.reports.length }}</span>
        <span>平均长度: {{ result.avgLength }} bp</span>
        <span>长度标准差: ±{{ result.lengthDeviation }} bp</span>
      </div>
    </div>

    <!-- Statistics Cards -->
    <div v-if="result" class="grid grid-cols-3 gap-2">
      <div class="p-3 bg-gray-900/50 rounded-lg border border-gray-700">
        <div class="text-xs text-gray-500 mb-1">无效字符</div>
        <div
          class="text-xl font-bold"
          :class="result.totalInvalidChars > 0 ? 'text-red-400' : 'text-emerald-400'"
        >
          {{ result.totalInvalidChars }}
        </div>
      </div>
      <div class="p-3 bg-gray-900/50 rounded-lg border border-gray-700">
        <div class="text-xs text-gray-500 mb-1">低复杂度区域</div>
        <div
          class="text-xl font-bold"
          :class="result.totalLowComplexityRegions > 0 ? 'text-yellow-400' : 'text-emerald-400'"
        >
          {{ result.totalLowComplexityRegions }}
        </div>
      </div>
      <div class="p-3 bg-gray-900/50 rounded-lg border border-gray-700">
        <div class="text-xs text-gray-500 mb-1">长度异常序列</div>
        <div
          class="text-xl font-bold"
          :class="result.lengthOutliers.length > 0 ? 'text-yellow-400' : 'text-emerald-400'"
        >
          {{ result.lengthOutliers.length }}
        </div>
      </div>
    </div>

    <!-- Length Outliers Warning -->
    <div
      v-if="result && result.lengthOutliers.length > 0"
      class="p-3 bg-yellow-900/20 border border-yellow-700/50 rounded-lg"
    >
      <div class="flex items-center gap-2 text-yellow-400 text-sm font-medium">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        长度偏差警告
      </div>
      <div class="mt-1 text-xs text-yellow-300">
        以下序列长度偏离平均值超过50%: {{ result.lengthOutliers.join(', ') }}
      </div>
    </div>

    <!-- Per-sequence details -->
    <div v-if="result" class="space-y-2">
      <div class="text-xs font-medium text-gray-400">序列详情</div>
      <div
        v-for="report in result.reports"
        :key="report.seqId"
        class="border rounded-lg overflow-hidden"
        :class="{
          'border-gray-700': getReportStatus(report) === 'pass',
          'border-yellow-700/50': getReportStatus(report) === 'warning',
          'border-red-700/50': getReportStatus(report) === 'error'
        }"
      >
        <button
          @click="toggleReport(report.seqId)"
          class="w-full px-3 py-2 flex items-center justify-between bg-gray-800 hover:bg-gray-750 transition-colors text-left"
        >
          <div class="flex items-center gap-2">
            <div
              class="w-2 h-2 rounded-full"
              :class="{
                'bg-emerald-500': getReportStatus(report) === 'pass',
                'bg-yellow-500': getReportStatus(report) === 'warning',
                'bg-red-500': getReportStatus(report) === 'error'
              }"
            ></div>
            <span class="text-sm text-gray-200">{{ report.seqName }}</span>
          </div>
          <div class="flex items-center gap-3">
            <span class="text-xs text-gray-500">{{ report.length }} bp</span>
            <span class="text-xs text-gray-500">GC: {{ report.gcContent }}%</span>
            <svg
              class="w-4 h-4 text-gray-500 transition-transform"
              :class="{ 'rotate-180': expandedReports.has(report.seqId) }"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        <div v-if="expandedReports.has(report.seqId)" class="px-3 py-2 bg-gray-900/50 border-t border-gray-700 space-y-2">
          <!-- Warnings -->
          <div v-if="report.warnings.length > 0" class="space-y-1">
            <div
              v-for="(warning, idx) in report.warnings"
              :key="idx"
              class="text-xs flex items-start gap-2"
              :class="report.hasErrors && idx === 0 ? 'text-red-400' : 'text-yellow-400'"
            >
              <svg class="w-3 h-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{{ warning }}</span>
            </div>
          </div>

          <!-- Invalid characters list -->
          <div v-if="report.invalidChars.length > 0" class="mt-2">
            <div class="text-xs text-gray-500 mb-1">无效字符位置:</div>
            <div class="flex flex-wrap gap-1">
              <span
                v-for="(inv, idx) in report.invalidChars.slice(0, 10)"
                :key="idx"
                class="px-1.5 py-0.5 bg-red-900/30 text-red-400 text-xs rounded font-mono"
              >
                {{ inv.char }}@{{ inv.position }}
              </span>
              <span v-if="report.invalidChars.length > 10" class="text-xs text-gray-500">
                ... 还有 {{ report.invalidChars.length - 10 }} 个
              </span>
            </div>
          </div>

          <!-- Low complexity regions -->
          <div v-if="report.lowComplexityRegions.length > 0" class="mt-2">
            <div class="text-xs text-gray-500 mb-1">低复杂度区域:</div>
            <div class="space-y-1">
              <div
                v-for="(region, idx) in report.lowComplexityRegions.slice(0, 5)"
                :key="idx"
                class="text-xs text-yellow-300 font-mono"
              >
                {{ formatPosition(region.start) }} - {{ formatPosition(region.end) }}
                (复杂度: {{ region.complexity }}%)
              </div>
              <span v-if="report.lowComplexityRegions.length > 5" class="text-xs text-gray-500">
                ... 还有 {{ report.lowComplexityRegions.length - 5 }} 个区域
              </span>
            </div>
          </div>

          <div v-if="report.warnings.length === 0" class="text-xs text-emerald-400 flex items-center gap-2">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            序列质量良好
          </div>
        </div>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="!result" class="text-center py-6 text-gray-500 text-sm">
      暂无质量检查结果
    </div>
  </div>
</template>
