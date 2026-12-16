```yaml
apiVersion: apps/v1
kind: Deployment
spec:
	replicas: 3
	template:
		spec:
			containers:
			- image: nginx
```



```bash 
$ kubectl apply -f deploy.yaml
```