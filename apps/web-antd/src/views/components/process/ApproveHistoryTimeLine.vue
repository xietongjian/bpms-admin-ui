<script lang="ts" setup>
import { ref, unref, watch } from 'vue';

import {
  CheckOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  StopOutlined,
  UserOutlined,
} from '@ant-design/icons-vue';
import { Avatar, Col, List, Row, Space, Tag, Timeline } from 'ant-design-vue';

import { getCommentInfosByProcessInstanceId } from '#/api/flowable/bpmn/modelInfo';
import { getFormatCode } from '#/utils';
import { EmpInfo } from '#/views/components/EmpInfo';
const props = defineProps({
  procInstId: {
    type: String,
    default: '',
  },
});

// import { BasicTitle } from '@/components/Basic';

const TimelineItem = Timeline.Item;

const approveHistoryVisibility = ref(false);

const ListItem = List.Item;
const ListItemMeta = List.Item.Meta;

const historyList = ref([]);
const approvalHistoryLoading = ref(false);

function handleShowApproveHostiry() {
  approveHistoryVisibility.value = !unref(approveHistoryVisibility);
  if (
    unref(approveHistoryVisibility) &&
    unref(historyList).length === 0 &&
    props.procInstId
  ) {
    approvalHistoryLoading.value = true;
    getCommentInfosByProcessInstanceId({ procInstId: props.procInstId })
      .then((res) => {
        historyList.value = res;
      })
      .finally(() => {
        approvalHistoryLoading.value = false;
      });
  }
}

watch(
  () => props.procInstId, // 监听
  () => {
    // props.procInstId;
    approveHistoryVisibility.value = false;
    historyList.value = [];
  },
);
</script>
<template>
  <div
    class="approve-history-box absolute inset-y-0 right-0 z-[999999] h-full shadow-[-10px_-4px_6px_-10px_rgb(0_0_0/30%)] [&_.ctrl-btn]:absolute [&_.ctrl-btn]:left-[-20px] [&_.ctrl-btn]:top-0 [&_.ctrl-btn]:z-[9999] [&_.ctrl-btn]:cursor-pointer [&_.ctrl-btn]:text-[20px] [&_.approve-history-list]:h-full [&_.approve-history-list]:w-[300px] [&_.approve-history-list]:max-w-[300px] [&_.approve-history-list]:overflow-y-auto [&_.approve-history-list]:pl-[20px] [&_.approve-history-list.close]:m-0 [&_.approve-history-list.close]:w-0 [&_.approve-history-list.close]:p-0"
  >
    <div
      class="ctrl-btn"
      @click="handleShowApproveHostiry"
      :title="approveHistoryVisibility ? '隐藏审批记录' : '显示审批记录'"
    >
      <MenuUnfoldOutlined v-if="approveHistoryVisibility" />
      <MenuFoldOutlined v-else />
    </div>

    <div
      class="approve-history-list"
      :class="{ close: !approveHistoryVisibility }"
      v-loading="approvalHistoryLoading"
    >
      <div class="mb-2 font-bold">审批记录</div>
      <List
        :loading="approvalHistoryLoading"
        item-layout="horizontal"
        :data-source="historyList"
      >
        <template #renderItem="{ item }">
          <ListItem v-if="item.type !== 'SPJS'">
            <ListItemMeta>
              <template #description>
                <div
                  v-if="item.type !== 'SPJS'"
                  v-html="getFormatCode(item.message || '无')"
                ></div>
              </template>
              <template #title>
                <Row type="flex">
                  <Col flex="1 1 200px">
                    <Space>
                      <span class="font-bold">
                        {{ item.personalName }}
                        <span
                          style="font-weight: normal; color: gray"
                          v-if="item.activityName"
                        >
                          （{{ item.activityName }}）
                        </span>
                      </span>
                      <Tag
                        :color="
                          item.type === 'BH' || item.type === 'LCZZ'
                            ? 'error'
                            : 'success'
                        "
                      >
                        <span class="font-bold">{{ item.typeName }}</span>
                      </Tag>
                    </Space>
                  </Col>
                  <Col flex="0 1 200px" class="text-right">
                    <span>{{ item.time }}</span>
                  </Col>
                </Row>
              </template>
              <template #avatar>
                <!-- 判断如果是终止或结束，则显示终止/办结图标 -->
                <div class="text-center">
                  <div v-if="item.type === 'SPJS'">
                    <Avatar style="background-color: #87d068">
                      <template #icon>
                        <CheckOutlined />
                      </template>
                    </Avatar>
                  </div>

                  <EmpInfo
                    v-else
                    :no="item.personalCode"
                    :name="item.personalName"
                  >
                    <Avatar
                      v-if="item.personalHeadImg"
                      :src="item.personalHeadImg"
                    >
                      {{ item.personalName }}
                    </Avatar>
                    <Avatar v-else style="background-color: #87d068">
                      <template #icon>
                        <UserOutlined />
                      </template>
                    </Avatar>
                  </EmpInfo>
                </div>
              </template>
            </ListItemMeta>
          </ListItem>

          <ListItem v-if="item.type === 'LCZZ' || item.type === 'SPJS'">
            <ListItemMeta>
              <template #avatar>
                <!-- 判断如果是终止或结束，则显示终止/办结图标 -->
                <div class="text-center">
                  <div v-if="item.type === 'SPJS'">
                    <Avatar style="background-color: #87d068">
                      <template #icon>
                        <CheckOutlined />
                      </template>
                    </Avatar>
                  </div>
                  <div v-if="item.type === 'LCZZ'">
                    <Avatar style="background-color: #ff4d4f">
                      <template #icon>
                        <StopOutlined />
                      </template>
                    </Avatar>
                  </div>
                </div>
              </template>
              <template #title>
                <Row type="flex">
                  <Col flex="1 1 200px">
                    <Space>
                      <Tag :color="item.type === 'LCZZ' ? 'error' : 'success'">
                        <span class="font-bold">{{ item.typeName }}</span>
                      </Tag>
                    </Space>
                  </Col>
                </Row>
              </template>
            </ListItemMeta>
          </ListItem>
        </template>
      </List>
      <!--      <Timeline>
              <TimelineItem color="green" v-for="item in historyList" >
                <p>Solve initial network problems 1</p>
                <p>Solve initial network problems 2</p>
                <p>Solve initial network problems 3 2015-09-01</p>
              </TimelineItem>
              <TimelineItem color="#00CCFF">
                <template #dot>
                  <SmileOutlined />
                </template>
                <p>Custom color testing</p>
              </TimelineItem>
            </Timeline>-->
    </div>
  </div>
</template>
