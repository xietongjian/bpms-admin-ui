<script lang="ts" setup>
import type { Recordable } from '@vben/types';

import { onMounted, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';

import {
  Badge,
  Button,
  List,
  message,
  Popconfirm,
  Popover,
  Space,
  Tabs,
  Tooltip,
  TypographyLink,
} from 'ant-design-vue';

import {
  delFormDraftById,
  findMyProcessinstancesPagerModel,
  getAppingTasksPagerModel,
  getApplyedTasksPagerModel,
  getDraftPageList,
} from '#/api/process/process';
import todoIcon from '#/assets/images/todo-icon.png';
import { EmpInfo } from '#/views/components/EmpInfo';
import { ProcessFormPreviewDrawer } from '#/views/components/preview';
const TabPane = Tabs.TabPane;

const router = useRouter();

const processFormPreviewDrawerRef = shallowRef();

const ListItem = List.Item;
const ListItemMeta = List.Item.Meta;
const todoLoading = ref(true);
const launchedLoading = ref(true);
const haveDownLoading = ref(true);
const draftLoading = ref(true);
const todoPagination = {
  onChange: (page: number) => {
    fetchTodoData(page);
  },
  size: 'small',
  total: 0,
  pageSize: 10,
  hideOnSinglePage: true,
};
const haveDownPagination = {
  onChange: (page: number) => {
    fetchHaveDownData(page);
  },
  size: 'small',
  total: 0,
  pageSize: 10,
  hideOnSinglePage: true,
};
const launchedPagination = {
  onChange: (page: number) => {
    fetchLaunchedData(page);
  },
  size: 'small',
  total: 0,
  pageSize: 10,
  hideOnSinglePage: true,
};

const draftPagination = {
  onChange: (page: number) => {
    fetchDraftData(page);
  },
  size: 'small',
  total: 0,
  pageSize: 10,
  hideOnSinglePage: true,
};

const todoPageData = ref({});
const haveDownPageData = ref({});
const launchedPageData = ref({});
const draftPageData = ref({});

onMounted(() => {
  fetchTodoData(1, 10);
  fetchLaunchedData(1, 0);
  fetchHaveDownData(1, 0);
  fetchDraftData(1, 10);
});

// const [
//   registerProcessFormModal,
//   { openModal: openProcessFormModal, setModalProps: setProcessFormModalProps },
// ] = useModal();

function handleProcessFormVisibleChange() {
  if (activeKey.value === 'todo') {
    setTimeout(() => {
      fetchTodoData(1);
    }, 2);
  }
}

function handleViewForm(record: Recordable<any>) {
  processFormPreviewDrawerRef.value
    .setData({
      ...record,
      procInstId: record.processInstanceId,
      modelKey: record.processDefinitionKey,
      showOperation: activeKey.value === 'todo',
      viewFormTitle: record.formName,
    })
    .open();
}

function handleToMore() {
  if (activeKey.value === 'todo') {
    router.push({ name: 'Todo' });
  } else if (activeKey.value === 'haveDown') {
    router.push({ name: 'HaveDown' });
  } else if (activeKey.value === 'launched') {
    router.push({ name: 'Launched' });
  } else if (activeKey.value === 'draft') {
    router.push({ name: 'Launch' });
  }
}

async function fetchTodoData(pageNum = 1, pageSize = 10) {
  todoLoading.value = true;

  try {
    const params = {
      query: { pageSize, pageNum },
      entity: {},
    };
    const res = await getAppingTasksPagerModel(params);
    todoPageData.value = res;
    todoPagination.total = res.total;
  } catch {
  } finally {
    todoLoading.value = false;
  }
}

async function fetchHaveDownData(pageNum = 1, pageSize = 10) {
  haveDownLoading.value = true;

  try {
    const params = {
      query: { pageSize, pageNum },
      entity: {},
    };
    const res = await getApplyedTasksPagerModel(params);
    haveDownPageData.value = res;
    haveDownPagination.total = res.total;
  } catch {
  } finally {
    haveDownLoading.value = false;
  }
}

async function fetchLaunchedData(pageNum = 1, pageSize = 10) {
  launchedLoading.value = true;

  try {
    const params = {
      query: { pageSize, pageNum },
      entity: {},
    };
    const res = await findMyProcessinstancesPagerModel(params);
    launchedPageData.value = res;
    launchedPagination.total = res.total;
  } catch {
  } finally {
    launchedLoading.value = false;
  }
}

async function fetchDraftData(pageNum = 1, pageSize = 10) {
  draftLoading.value = true;
  try {
    const res: any = await getDraftPageList({ pageSize, pageNum });
    draftPageData.value = res;
    draftPagination.total = res.total || 0;
  } catch (error) {
    console.error(error);
  } finally {
    draftLoading.value = false;
  }
}

async function handleDelFormDraftById(id: string) {
  try {
    const res: any = await delFormDraftById({ id });
    if (res?.success) {
      message.success(res.msg || '删除成功');
      fetchDraftData(1, 10);
    } else {
      message.error(res?.msg || '删除失败');
    }
  } catch (error) {
    console.error(error);
  }
}

const activeKey = ref('todo');
const tabList = [
  {
    key: 'todo',
    tab: '待办',
  },
  {
    key: 'launched',
    tab: '已发',
  },
  {
    key: 'haveDown',
    tab: '已办',
  },
  {
    key: 'draft',
    tab: '草稿',
  },
  {
    key: 'launch',
    tab: '发起',
  },
];
const onTabChange = (value: string) => {
  if (value === 'todo') {
    fetchTodoData();
  } else if (value === 'launched') {
    fetchLaunchedData();
  } else if (value === 'haveDown') {
    fetchHaveDownData();
  } else if (value === 'draft') {
    fetchDraftData();
  }
  if (value === 'launch') {
    router.push({ name: 'Launch' });
    return;
  }
  activeKey.value = value;
};
</script>
<template>
  <div class="x-card">
    <div
      class="flex h-12 flex-none flex-row flex-nowrap items-center justify-between whitespace-nowrap border-b border-border bg-card/90 px-2"
    >
      <div
        class="flex min-w-0 flex-row flex-nowrap items-center gap-[2px] whitespace-nowrap"
      >
        <img :src="todoIcon" alt="" class="h-8 w-8 shrink-0 object-contain" />
        <span class="text-[15px] leading-none whitespace-nowrap">办件中心</span>
      </div>
      <div class="ml-auto flex-none whitespace-nowrap">
        <Button
          type="link"
          class="!px-1 !text-primary whitespace-nowrap dark:!text-blue-400"
          size="small"
          @click="handleToMore()"
        >
          更多
        </Button>
      </div>
    </div>
    <div class="flex min-h-0 flex-1 flex-col overflow-hidden bg-card/80">
      <div class="h-10 flex-none px-2">
        <Tabs
          v-model:active-key="activeKey"
          @change="(key) => onTabChange(key)"
          size="small"
          class="[&_.ant-tabs-nav]:!mb-0"
        >
          <TabPane v-for="pane in tabList" :key="pane.key">
            <template #tab>
              <Badge
                v-if="pane.key === 'todo'"
                :count="todoPageData.total"
                :offset="[3, -3]"
                :number-style="{ fontSize: '10px' }"
                size="small"
                :show-zero="false"
              >
                {{ pane.tab }}
              </Badge>
              <span v-else>{{ pane.tab }}</span>
            </template>
          </TabPane>
        </Tabs>
      </div>
      <div
        class="min-h-0 flex-1 overflow-y-auto pb-2 [&_.ant-list-item-meta-avatar]:!me-1"
      >
        <div class="flex" v-if="activeKey === 'todo'">
          <List
            class="flex-1"
            size="small"
            :loading="todoLoading"
            item-layout="horizontal"
            :pagination="todoPagination"
            :data-source="todoPageData.rows"
          >
            <template #renderItem="{ item }">
              <ListItem
                class="bg-secondary-foreground/5 hover:bg-secondary-foreground/10"
              >
                <ListItemMeta>
                  <template #description>
                    <Space class="text-[12px] [&_*]:text-[12px]">
                      <span>
                        <EmpInfo
                          :no="item.startPersonCode"
                          :name="item.startPersonName"
                        >
                          <TypographyLink>
                            {{ item.startPersonName }}
                          </TypographyLink>
                        </EmpInfo>
                        发起， 任务接收时间
                      </span>
                      <span>{{ item.createTime }}</span>
                    </Space>
                  </template>
                  <template #title>
                    <TypographyLink @click="handleViewForm(item, 'todo')">
                      {{ item.formName }}
                    </TypographyLink>
                  </template>
                  <template #avatar>
                    <Tooltip :title="item.processStatusName">
                      <Badge
                        v-if="item.processStatus === 'applying'"
                        color="blue"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'end'"
                        color="gray"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'zz'"
                        color="red"
                      />
                      <Badge v-else color="gray" />
                    </Tooltip>
                  </template>
                </ListItemMeta>
              </ListItem>
            </template>
          </List>
        </div>
        <div class="flex-1" v-else-if="activeKey === 'haveDown'">
          <List
            :loading="haveDownLoading"
            size="small"
            item-layout="horizontal"
            :pagination="haveDownPagination"
            :data-source="haveDownPageData.rows"
          >
            <template #renderItem="{ item }">
              <ListItem
                class="bg-secondary-foreground/5 hover:bg-secondary-foreground/10"
              >
                <ListItemMeta>
                  <template #description>
                    <Space class="text-[12px] [&_*]:text-[12px]">
                      <span>
                        <EmpInfo
                          :no="item.startPersonCode"
                          :name="item.startPersonName"
                        >
                          <TypographyLink>
                            {{ item.startPersonName }}
                          </TypographyLink>
                        </EmpInfo>
                        发起
                      </span>
                      <span>{{ item.createTime }}</span>
                    </Space>
                  </template>
                  <template #title>
                    <TypographyLink @click="handleViewForm(item, 'haveDown')">
                      {{ item.formName }}
                    </TypographyLink>
                  </template>
                  <template #avatar>
                    <Tooltip :title="item.processStatusName">
                      <Badge
                        v-if="item.processStatus === 'applying'"
                        color="blue"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'end'"
                        color="gray"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'zz'"
                        color="red"
                      />
                      <Badge v-else color="gray" />
                    </Tooltip>
                  </template>
                </ListItemMeta>
              </ListItem>
            </template>
          </List>
        </div>
        <div class="flex-1" v-else-if="activeKey === 'launched'">
          <List
            :loading="launchedLoading"
            size="small"
            item-layout="horizontal"
            :pagination="launchedPagination"
            :data-source="launchedPageData.rows"
          >
            <template #renderItem="{ item }">
              <ListItem
                class="bg-secondary-foreground/5 hover:bg-secondary-foreground/10"
              >
                <ListItemMeta>
                  <template #description>
                    <div class="text-[12px] [&_*]:text-[12px]">
                      <div v-if="item.endTime">
                        待办人：
                        <template
                          v-for="itm in item.currentAssignees"
                          :key="itm.code || itm.name"
                        >
                          <EmpInfo
                            v-if="itm.type === 'user'"
                            :no="itm.code"
                            :name="itm.name"
                          />
                          <Popover v-else title="角色信息">
                            <template #content>
                              <div>名称：{{ itm.name }}</div>
                              <div>标识：{{ itm.code }}</div>
                            </template>
                            {{ itm.name }}
                          </Popover>
                        </template>
                      </div>
                      <div v-if="!item.endTime">
                        发起时间：{{ item.startTime }}
                      </div>
                      <div v-else>
                        审批时间：{{ item.startTime }} - {{ item.endTime }}
                      </div>
                    </div>
                  </template>
                  <template #title>
                    <TypographyLink @click="handleViewForm(item, 'launched')">
                      {{ item.formName }}
                    </TypographyLink>
                  </template>
                  <template #avatar>
                    <Tooltip :title="item.processStatusName">
                      <Badge
                        v-if="item.processStatus === 'applying'"
                        color="blue"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'end'"
                        color="gray"
                      />
                      <Badge
                        v-else-if="item.processStatus === 'zz'"
                        color="red"
                      />
                      <Badge v-else color="gray" />
                    </Tooltip>
                  </template>
                </ListItemMeta>
              </ListItem>
            </template>
          </List>
        </div>
        <div class="flex-1" v-else-if="activeKey === 'draft'">
          <List
            :loading="draftLoading"
            size="small"
            item-layout="horizontal"
            :pagination="draftPagination"
            :data-source="draftPageData.rows"
          >
            <template #renderItem="{ item }">
              <ListItem
                class="bg-secondary-foreground/5 hover:bg-secondary-foreground/10 group/draft"
              >
                <ListItemMeta>
                  <template #description>
                    <Space class="text-[12px] [&_*]:text-[12px]">
                      <span>{{ item.createTime }}</span>
                    </Space>
                  </template>
                  <template #title>
                    <TypographyLink @click="handleViewForm(item, 'draft')">
                      {{ item.name || item.formName }}
                    </TypographyLink>
                    <span class="group-hover/draft:visible invisible ml-2">
                      <Popconfirm
                        title="确定要删除吗？"
                        ok-text="确认"
                        cancel-text="取消"
                        :ok-button-props="{ danger: true }"
                        @confirm="handleDelFormDraftById(item.id)"
                      >
                        <TypographyLink class="!text-red-500">删除</TypographyLink>
                      </Popconfirm>
                    </span>
                  </template>
                </ListItemMeta>
              </ListItem>
            </template>
          </List>
        </div>
      </div>
    </div>
    <ProcessFormPreviewDrawer
      ref="processFormPreviewDrawerRef"
      @on-close="handleProcessFormVisibleChange"
    />
    <!--    <ProcessFormModal
            @register="registerProcessFormModal"
            @visible-change="handleProcessFormVisibleChange"
        />-->
  </div>
</template>

<style lang="scss" scoped>
@use '../index.scss';
</style>
