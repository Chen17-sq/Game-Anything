# Clinic Scheduler

From the repository root, run `node harness/cli/ga.mjs serve games/os-clinic`.
Open the printed URL and add `?lang=en&seed=1000` for a repeatable shift.

1. Choose **Start**, **Admit**, then **Room 1**. The first patient sees a doctor. Admit another patient to advance the consultation and let the doctor order the test. Use the free room while the lab runs.
2. Fill both rooms as soon as the second opens. Use **Preempt** for urgent cases. When all seats are full, **Swap Lab** frees a seat. **Activate** brings a patient back after their results arrive.
3. Use **Next Tick** to advance time when needed. Resolve all 12 patients before time runs out. A second walkout ends the shift in defeat.

Every scheduling action advances one time slice. If the clinic is waiting for a lab report or an arrival, use **Next Tick**.

Select a patient to keep their state highlighted on the board. The board also shows workload, remaining doctor time and the next step. Use **Chart** to inspect the details. Select the same patient again, click empty floor or choose **×** to stop tracking. Viewing a chart takes no time.

Use Tab and Shift+Tab to move between buttons, Enter or Space to choose, and Esc to pause or resume. Choose **Replay Shift** to repeat the shift.

# 门诊调度室

在仓库根目录运行 `node harness/cli/ga.mjs serve games/os-clinic`，打开终端显示的网址。
在网址末尾加上 `?lang=zh-CN&seed=1000` 可复现同一班次。

1. 依次选择「开始」「挂号建档」「进1诊室」。第一位患者开始初诊。给下一位患者挂号时，医生完成初诊并开出化验单。趁患者化验时，用空出的诊室接诊。
2. 第二间诊室开放后，尽量让两间诊室同时看诊。遇到急诊可用「急诊抢占」。座位满时，用「挂起化验」腾出座位，等报告出来后再「激活回厅」。
3. 需要等待时选择「下一时间片」。在时限内处理完 12 位患者即可获胜。第 2 位患者超时离院时，本班次失败。

每次调度操作都会推进一个时间片。如果暂时没有可做的操作，点「下一时间片」等待化验报告或新患者。

点选患者，看板会持续高亮其当前状态，并显示任务复杂度、剩余诊疗时间和下一步。点「查看病历」展开详情。再点一次患者、空地或「×」即可取消追踪。查看病历不消耗时间片。

用 Tab 和 Shift+Tab 切换按钮，按 Enter 或空格确认，按 Esc 暂停或继续。结算后选择「再来一班」可重试同一班次。
