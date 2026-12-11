output "cluster_name" {
  value = module.eks.cluster_name
}

output "configure_kubectl" {
  value = "aws eks update-kubeconfig --region ${var.region} --name ${module.eks.cluster_name}"
}

output "lb_controller_role_arn" {
  description = "Role ARN for the AWS Load Balancer Controller service account"
  value       = module.lb_controller_irsa.iam_role_arn
}
