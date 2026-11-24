<script lang="ts" setup>
import {
  FileExcelOutlined,
  FileMarkdownOutlined,
  FileOutlined,
  FilePdfOutlined,
  FilePptOutlined,
  FileTextOutlined,
  FileWordOutlined,
  FileZipOutlined,
} from '@ant-design/icons-vue';

defineProps({
  fileType: { default: '', type: String },
  filePath: { default: '', type: String },
});
</script>
<template>
  <div class="ml-[2px] h-full">
    <FileExcelOutlined v-if="['XLS', 'XLSX'].includes(fileType)" />
    <span
      v-else-if="['GIF', 'PNG', 'BMP', 'JPG', 'JPEG'].includes(fileType)"
      class="block h-full w-9 overflow-hidden rounded-md text-center outline-1 outline-offset-1 outline-blue-500 flex items-center"
    >
      <img :src="filePath" class="block h-full w-full object-contain" />
    </span>
    <FileMarkdownOutlined v-else-if="['MD'].includes(fileType)" />
    <FilePdfOutlined v-else-if="fileType === 'PDF'" />
    <FilePptOutlined v-else-if="['PPT', 'PPTX'].includes(fileType)" />
    <FileWordOutlined v-else-if="['DOC', 'DOCX'].includes(fileType)" />
    <FileZipOutlined
      v-else-if="['ZIP', 'RAR', '7Z', 'TAR', 'GZ', 'BZ2'].includes(fileType)"
    />
    <FileTextOutlined v-else-if="fileType === 'TXT'" />
    <FileOutlined v-else />
  </div>
</template>
