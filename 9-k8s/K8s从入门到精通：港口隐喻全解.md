  

老马我之前部署微服务，三个docker容器， 手动docker run1把缩， 结果要扩容到20个的时候，我整个人都不好了，

你这就是手工码头模式， 几箱子或你自己搬得动100箱呢， 你得请一整支港口团队来帮你调度， 
所以k8s就是那个港口管理系统，没错，他不搬箱子，
他指挥所有箱子该怎么搬，放哪挂了怎么补，你只需要告诉他，我要20个这样的箱子，剩下的他全包，

我记得最早用docker的时候，几个命令就能跑起来，为什么后来变得这么复杂，

因为规模变了，一个容器好管十个，
你就得用compose编排100个跨机器的swarm，力不从心了，

那K8S是google1开始就设计好的，

K8S脱胎于google内部的bug系统，他们管了十几年，几10亿个容器，把踩过的坑全总结成了K8S的设计，
2014年开源，直接成了行业标准，

十几年的经验浓缩成一个项目，那得避了多少坑啊，

所以你学K8S本质上是在学google的容器管理方法论，

这图好大，我一看到K8S架构图就头大，组件太多了，

别慌，你就把它想象成港口的两个核心区域，上面是调度塔，
下面是码头泊位，调度塔负责决策泊位，负责干活，

那API server就是那个最大最中间的楼，

对它是整个港口的唯一入口，不管你是要查信息，
改配置还是部署新集装箱，所有请求都必须经过他，他就是门卫兼前台，

etcd呢这个我不太理解，

etcd就是港口的档案室，所有集装箱放在哪，谁有权访问。
现在什么状态全记在里面，它是整个集群的记忆，

那scheduler和controller manager分别管什么，

schedule是调度员，新来了一个集装箱，

他决定放哪个部位，

controler manager是巡检员不停的巡查，

发现实际情况跟计划不一致，

就赶紧修正，

泊位里面有三个核心角色，

他们分别干什么，

对CUBT是管家，

负责跟调度塔汇报，

我这现在什么情况，

然后按指令起停机装箱，

没有CUBT这个部位就废了，

cube proxy呢，

cube proxy是网络路由器，

集装箱之间要通信，

外部要访问集装箱，

都得靠它维护网络规则，

他保证请求能准确到达目标集装箱，

container就是真正跑容器的引擎，

对吧没错，

CUBERT说启动一个容器，

container就负责真正拉镜像，

创建进程，

管理生命周期，

他是真正搬箱子的手，

所以CUBATE是大脑，

cuba proxy是神经系统，

container是手脚，

这个比喻到位，

我一直好奇，

我敲完cooper cctl apply之后到底发生了什么，

好跟着这个光球走一趟，

首先你的请求到了API server，

它是唯一的入口，

API server会做四件事，

验证你的身份，

检查你的权限，

校验YAML格式，

然后把信息存进act，

存进act就算记录在案了，

对act1存好，

schedule就会注意到有一个新的deployment，

要跑三个pod，

我得给他们找泊位，

他会评估每个node的资源标签亲和性，

选出最合适的node，

然后呢，

scheduler把决定告诉API server。

API server再写入act目标，

node上的CUBT一直在watch API server，

一发现有新活了，

就立刻开始创建pod拉镜像，

启动容器，

做健康检查，

容器跑起来之后，

CUBT上报状态，

这个光球就跑完全程了，

所以整个过程就是cooper Ctrl API server act schedule，

act cubate容器，

核心链路就是这样，

但controller manager在后台默默看着，

确保实际状态跟期望状态一致，

这才是声明式的精髓，

你说要什么K8S负责，

怎么答到，

我一直有个疑问，

pod和容器到底什么关系，

不就是一个东西吗，

完全不是，

pod是K8S的最小调度单位，

容器是pod里面的运行单元，

一个pod可以装一个容器，

也可以装多个，

为什么要装多个一个容器，

一个pod不更简单，

有时候两个进程必须紧密协作，

比如你的主应用和一个日志收集agent放在同一个pod里，

他们共享网络和存储通信开销几乎为零哦，

共享网络就是说他们用同一个IP对同一个pod里的容器共享network name space，

互相可以用local host访问共享，

win就是同一个目录，

两边都能读写，

那为什么不直接用两个进程跑在一个容器里，

因为容器的最佳实践是一个容器，

一个职责分成两个容器，

各自独立升级，

独立伸缩又通过pod共享资源，

这是最佳平衡，

deployment和REPLICSET，

我一直搞混他们到底什么关系，

你就把deployment想象成蓝图，

REPLICASET是复制机器。

deployment说我要三个一模一样的pod raid set就负责维持这个数量，

那为什么要分开两层，

直接一个东西管不就行了，

因为deployment不光管数量，

他还管版本，

你看刚才的滚动更新，

deployment创建了一个新的raid set v2，

逐步把pod从旧raid set迁移到新的上面，

这就是滚动更新的底层原理啊，

所以回滚就是切回旧的REPLICSET完全正确，

就replic set默认保留十个历史版本，

回滚就是把deployment指向旧的replic set秒级完成，

那如果有一个pod自己挂了呢，

replic set会立刻发现期望三个实际只有两个，

马上创建一个新的补上，

这就是声明式管理的核心，

你只管声明期望状态，

K8S负责达到并维持pod的IP一直在变，

客户端怎么知道该访问谁，

这就是service存在的意义，

你看到中间那个路牌了吗，

它有一个固定的虚拟IP cluster，

IP客户端只管访问这个IP service，

自动把请求转发到后端健康的pad，

那service怎么知道后端有哪些pod，

靠标签选择器label selector，

你在pod上贴标签，

App my app service，

用同样的选择器去匹配，

匹配上的pod就自动成为它的后端pod的增减变化，

end points列表实时更新，

所以不管pod怎么漂移，

客户端看到的永远是service的稳定地址，

对这就是服务发现的核心，

而且service还自带负载均衡，

默认轮询策略，

把请求均匀分给所有后端pod。

如果我想从集群外部访问呢，

那就用NO port或load balancer类型的service cluster IP只能集群内部访问，

NO port在每个node上开一个端口，

load balancer在加一层云厂商的外部负载均衡器，

一个集群里不同团队的东西混在一起不会乱吗，

所以有name space，

它就是虚拟分区，

你可以在同一个集群里创建dave staging production，

三个name space，

彼此资源默认隔离，

就像同一个港口划分不同的港区，

没错，

NAMESPACE隔离了资源名称和大部分访问控制，

但网络上默认还是互通的，

要彻底隔离得加network policy，

config map和secret又是什么，

config map存普通配置信息，

数据库地址，

端口号，

这些secret存敏感信息密码证书token，

配合RBAC控制访问，

为什么要分开存，

直接写在YAML里不行吗，

写在YAML里，

意味着每次改配置都要重新构建镜像或者改deployment文件，

用config map和secret，

你可以独立管理配置，

独立更新pod重启就能拿到新值，

这才是云原生的配置哲学，

K8S的网络好像很复杂，

pod之间，

service之间，

外部访问之间都有网络，

其实就是三层，

最底层是pod网络，

K8S的原则是每个pod有自己的IP，

所有pod之间可以直接通信，

不需要net这个扁平网络是K8S自己实现的吗，

不是K8S只定义了规范，

具体实现靠CNI插件，

Calico，

Flannel，

CELIUM这些他们是网络工程师。

负责在你的基础设施上铺设出这个扁平网络，

中间那层service网络呢，

service网络是虚拟的，

cluster IP其实不存在于任何网卡上，

它只存在于APPETLES或IP vs规则里，

cube proxy负责维护这些规则，

把发网cluster IP的流量转到真实pod，

那ingress就是最外层的入口了，

对ingress是七层HTTP的流量入口，

可以根据域名和路径做路由，

example点com走前端service，

network policy呢，

刚才那个盾牌挺形象的，

network policy是pod级别的防火墙，

默认情况下pod之间网络全通，

你可以用network policy定义谁可以访问谁实现微隔离，

pod是临时的，

挂了数据就没了，

那数据库这种需要持久存储的怎么办，

用PV和PVC，

PV是实际的存储资源，

可以是本地磁盘，

NFS云盘，

PVC是pod的存储需求，

申请pod不直接找存储，

它通过PVC说我要20G的read write ones，

存储系统自动匹配，

匹配不到怎么办，

这就是storage class的价值动态供应，

你定义一个storage class，

比如fast SSD pvc没有现成PV可用时，

storage class自动调用云厂商API创建一个新的云盘并绑定，

你完全不用手动操作啊，

那有状态应用呢，

比如my SQL主从每个实例的数据不能混吧，

对用STATEFULSET，

它保证每个pod有稳定的名称，

比如MYSQL0，

MYSQL1和独立的pvc pod重建后会重新绑定原来的PVC数据不会丢，

也不会混，

所以无状态用deployment。

有状态用STATEFULSET，

这是最核心的区分原则，

K8S怎么知道把pd放到哪个node上，

调度器的工作分三步过滤，

打分绑定，

先排除不满足条件的node，

再在候选node中打分，

选最优的，

最后把pod绑定到选中的node，

哪些条件会过滤掉note，

最基础的是资源检查，

pod声明了requests node的剩余资源不够就直接排除，

然后是tint node可以设置排斥标签，

比如标记为NO schedule，

普通pad就过不去，

那如果我就是要让pod跑在有TT的node上呢，

给pod加toleration，

就像一把钥匙，

能打开对应的锁，

TT和toleration通常用于专用节点，

比如GPU节点只允许GPU任务，

affinity和TT有什么区别，

TT是排斥，

NO说我不欢迎你，

affinity是吸引pod，

说我偏好这个node，

一个推一个拉，

方向不同，

但互不冲突，

requests和limits又是什么，

requests是最低保障，

node上至少给你留这么多资源，

limits是最高上限，

你最多只能用这么多，

超了就被限流或杀掉，

这俩配合起来保证资源既不浪费，

也不抢占，

我之前部署应用pod一直爆forbidden说没有权限访问secret，

这是RBAC的问题吧，

大概率是RBAC就是K8S的门禁系统，

每个用户每个service account都得有明确的权限声明，

没声明的，

默认拒绝roll和cluster roll有什么区别，

roll是区域门禁卡，

只在某个name space内有效，

cluster roll是全局门禁卡，

整个集群通行。

比如只能看DAVE命名空间的pod，

用roll管理所有node，

用cluster roll，

那ROBINDING和cluster robinding呢，

他们是发卡的动作，

roll bending把一个roll绑定给某个用户或service account限定在某个name space，

cluster robinding是全集群范围的绑定，

所以最小权限原则就是只给需要的权限，

不要图省事，

直接cluster admin绝对正确，

生产环境绑cluster admin等于把所有钥匙都给了别人，

一旦被攻破，

就是全面失控，

按需分配，

越细越好，

pod跑起来了，

但还是访问不了，

有时候还会自己重启，

这是怎么回事，

大概率是探针没配好，

K8S有三种健康检查探针，

Startup probe，

Liveness probe，

Readiness，

Probe，

他们解决不同阶段的问题，

startup probe是干什么的，

有些应用启动很慢，

比如java应用加载一大堆依赖，

startup probe就是启动检查，

在他通过之前，

LIVENUS和readiness不会开始检查，

避免应用还没启动完就被误杀，

liveness probe就是检查还活着没，

对他定期检查容器是否还正常运行，

比如HTTP返回200或者TCP端口通，

如果连续几次失败，

CUBOT会杀掉容器重启，

这是自愈能力的基石，

那readiness probe呢，

readiness检查的是能不能接客，

比如应用正在加载缓存，

预热连接池虽然活着，

但还没准备好处理请求，

readiness失败的pod会被从service的end points中摘掉，

不接收流量，

但不会被重启。

所以LIVENESS管重启，

readiness管流量，

startup管慢启动保护，

三者配合才能保证应用稳定精辟，

而且探针配置不当是生产事故的高发区，

LIVENESS太敏感，

会频繁重启，

readiness没配，

会导致流量达到为就绪的pod pod出问题的时候，

那些crash loop back off，

Image pull back off，

看着就头疼，

怎么快速定位，

记住一个万能公式，

Cooper cctl，

Describe pod，

看events，

Cooper cctl logs，

看日志，

Cooper cctl logs previous，

看上一次崩溃的日志，

90%的问题，

这三条命令就能定位，

crash loop back off是最常见的吧，

对他表示容器反复崩溃，

重启根因很多启动命令错了，

依赖的服务没起来，

配置文件路径不对，

权限不足，

先看日志里的错误信息，

针对性解决，

image pull back off呢，

镜像拉不到三个常见原因，

镜像名或tag拼错了，

私有仓库没配image po secrets，

网络不通，

拉不到镜像，

第一件事先docker破试试能不能拉到o o m killed，

我遇到过，

但不确定limits该设多少，

先在测试环境跑一段时间，

用cooper Ctrl top pod看实际内存使用量，

然后把limits设为实际峰值的1.5到两倍，

太高浪费资源，

太低会被杀，

requests设为平均使用量，

还有什么常见的坑，

pending状态也常见，

通常是资源不足或者没有匹配的node pending，

看schedule events就知道了，

学了这么多概念，

到了生产环境还会踩坑吗。

会而且坑很多，

我给你画了一张B坑地图，

标注了五个最常见的生产及问题，

第一个不设资源限制，

我深有体会，

有一次一个java服务内存泄漏，

把整个node的资源吃光了，

其他服务全挂，

所以必须设requests和limits，

更进一步，

每个name space都应该设resource qua，

防止一个团队的失控，

影响整个集群，

liveness probe太敏感，

那个坑我也踩过，

pd不断重启，

但日志看着完全正常，

排查了好久，

liveness probe要给足够的容错空间，

Failure threshold，

设三次以上，

Period，

seconds不要太短，

特别注意，

如果probe用的是HTTP接口，

Mac接口要足够轻量，

pop disruption budget是什么，

p dB告诉K8S在自愿中断，

比如node维护升级时至少保留多少个pod在线，

没设PDB的话，

note drain可能同时干掉你所有副本，

造成服务中断，

最后那个resource quota的坑，

我也见过一个实习生跑了个无限循环的crown job，

把集群内存用完了，

所以每个name space的resource qua和limit range是安全底线，

不是可选项，

有没有一份调试必会命令清单，

每次出问题，

我都临时翻文档给你整理了六个最常用的第一cooper cctl describe，

看资源详情和events，

排查任何问题的起点，

这个我常用events里的信息最有价值，

第2cooper cctl logs f tale等于100，

实时跟踪日志，

加F是follow tail，

是只看最后100行，

不然日志太多。

刷屏多龙气pod怎么办，

加C1加容器名指定容器，

第3cooper Ctrl top查看资源使用率，

定位资源瓶颈，

第4cooper cctl get or wide，

广视角查看资源列表，

一眼看到状态异常的pod port forward，

我用的少，

Cooper ctrl port forward，

是调试神器，

直接把集群里的service映射到你本地端口，

不用暴露到公网就能测试开发环境，

超好用，

第6cooper Ctrl edit，

直接在线修改资源配置，

改完立刻生效，

调试时省去了重新apply的步骤，

K8S集群跑起来了，

怎么知道它运行的好不好，

靠，

可观测性三大支柱，

Matrix，

Login，

Tracing，

这三样东西缺一不可，

matrix就是PROMETHEUS加graph anna那套，

对promises us负责采集指标，

CPU内存炮的数量请求延迟，

这些graph fina负责可视化，

漂亮的仪表盘和图表，

两者配合就是集群的体检报告，

login呢日志系统elk，

也就是elastic search加LOGSTASH，

加KBA或者pll g prom tale，

加loci加GRAPANA，

把所有pod的日志集中收集索引，

查询出了问题，

先查日志，

比cooper cctl logs高效的多，

tracing我不太了解，

链路追踪微服务架构，

下一个请求可能经过十几个服务，

YAGGER或zip in能追踪每个请求的完整链路，

告诉你哪个环节慢了，

哪个环节出错了没有，

他排查跨服务问题，

就是大海捞针啊，

三个数据源能联动吗，

graph ana可以把matrix logs traces统一在一个面板里互相跳转。

比如看到某个指标异常，

直接跳到对应时间段的日志，

再跳到慢请求的链路，

这就是GRAPHA的关联分析能力，

理论学的差不多了，

能不能走一遍完整的部署流程，

好实战演练，

假设我们要部署一个web应用，

前端加后端API，

先写y a m l deployment和service一起写吗，

可以放一个文件，

也可以分开，

建议分开，

deployment管副本和更新策略，

service管网络暴露，

职责清晰，

维护方便，

写完直接apply，

先cooper，

Cctl，

Apply，

DRUN等于client校验一下语法没问题，

再apply，

养成习惯，

避免线上误操作，

pod起来之后怎么验证服务正常，

三步走，

第一cooper cctl get pods，

确认pod都是running，

且ready，

第2cooper cctl logs，

看应用日志有没有报错，

第3cooper Ctrl port forward，

本地测试，

或者用service的外部IP测试，

什么时候用note port，

什么时候用load balancer开发测试，

用NOPORT足够，

直接用node IP加端口访问生产环境，

如果有云厂商的lb，

就用load balancer类型，

它会自动创建外部负载均衡器，

如果用ingress统一入口service，

用cluster IP就行，

手动写YAML，

感觉好原始，

有没有更高效的方式，

有HMK8S的包管理器，

相当于app或样他把一组相关的y ml打包成一个chart，

你可以一键安装升级回滚整个应用，

chart长什么样，

就是一个目录结构，

chart e m l描述源信息，

values e ml定义可配置参数。

templates放模板化的YML，

你可以用花括号values replicaccount这样的go template语法做参数化，

所以同一个chart换个values文件就能部署到不同环境，

没错，

DAVE用values steve eml一个副本，

production用values prod eml，

五个副本加资源限制一个chart走天下，

HM之外，

还有什么值得学的，

按优先级来，

第一ARGOCD或flex直线githus get仓库便你的部署真相，

第2HPA基于CPU内存或自定义指标自动扩缩容，

第3SDO服务网格做流量治理，

熔断限流，

NTLS加密，

这三个掌握好，

你就从会用K8S进阶到用好K8S了，

学完这些我就算入门了吗，

你已经走过了主航线，

从理解架构到核心资源，

从网络存储到安全运维，

最后到生产实战，

但K8S是个大生态，

持续学习是常态，

接下来怎么深入，

三个建议，

第一动手链kilo koda，

play with k8S这些在线平台免费给你集群环境，

第二考KA认证，

倒逼拟系统掌握集群管理能力，

第三读官方文档，

K8S的官方文档质量极高，

是最好的学习资料，

有没有推荐的学习路径，

你今天的这条路线就是最高效的学习路径，

先理解架构，

再学核心资源对象，

然后深入网络存储安全，

最后到生产实践，

每一个环节都需要动手，

光看不练等于没学，

感谢老马，

从手工码头到智能港口，

感觉我对K8S有了全新的认识，

记住K8S不是目的，

解决实际问题才是学以致用，

边用边学，

你很快就能驾驭这座智能港口了。

祝你航行顺利。