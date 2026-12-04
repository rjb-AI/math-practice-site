# Review backlog simulation for Build Plan v5 (T3-6). 200 days, 433 sub-skills.
# Sub-skill enters review at half (day learned). Intervals 1,3,7,21,60, then 120.
import random, statistics
IV=[1,3,7,21,60,120]
def run(pace, p, rule, cap=15, days=200, seed=1):
    rnd=random.Random(seed)
    items=[]  # [due, step]
    learned=0; waiting_hist=[]; new_hist=[]; reviews_done=0
    for day in range(days):
        due=[it for it in items if it[0]<=day]
        due.sort(key=lambda it: it[0])
        waiting_before=len(due)
        today=due[:cap]
        for it in today:
            reviews_done+=1
            if rnd.random()<p:
                it[1]=min(it[1]+1,len(IV)-1)
            else:
                if rule=='v4': it[1]=0
                else:
                    # v5: wrong review -> fix-up; put right same day with prob p -> one step back, else to day 1
                    it[1]= max(it[1]-1,0) if rnd.random()<p else 0
            it[0]=day+IV[it[1]]
        left=waiting_before-len(today)
        # new learning
        if rule=='v4': n=pace
        else:
            # throttle: nothing waiting -> pace; 1..cap waiting -> 1 new; more than cap waiting -> 0 ("Reviews first")
            n = pace if left==0 else (1 if left<=cap else 0)
        n=min(n,433-learned)
        for _ in range(n): items.append([day+IV[0],0])
        learned+=n
        waiting_hist.append(left); new_hist.append(n)
    return dict(learned=learned, maxWait=max(waiting_hist), wait120=waiting_hist[119], wait200=waiting_hist[-1],
                done433=next((d for d in range(days) if sum(new_hist[:d+1])>=433),None), reviews=reviews_done)
for rule in ('v4','v5'):
  for pace in (2,3,4):
    for p in (0.9,0.85,0.8):
      rs=[run(pace,p,rule,seed=s) for s in range(5)]
      f=lambda k: round(statistics.mean([r[k] if r[k] is not None else 999 for r in rs]))
      print(rule,'pace',pace,'p',p,'maxWait',f('maxWait'),'wait@120',f('wait120'),'wait@200',f('wait200'),'learned',f('learned'),'all433 day',f('done433'))
